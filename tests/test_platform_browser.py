"""Integration UI + real API with isolated PostgreSQL data directory."""
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import unittest
import urllib.request
from playwright.sync_api import sync_playwright, Error

ROOT = Path(__file__).resolve().parents[1]


class PlatformBrowser(unittest.TestCase):
    maxDiff = None
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        cls.base = f'http://localhost:{port}'
        env = {**os.environ, 'PORT': str(port), 'APP_ORIGIN': cls.base,
               'DATA_DIR': cls.temp.name + '/db'}
        cls.log = open(cls.temp.name + '/server.log', 'w+')
        cls.process = subprocess.Popen(['node', 'server/index.mjs'], cwd=ROOT,
                                       env=env, stdout=cls.log, stderr=cls.log)
        for _ in range(100):
            try:
                urllib.request.urlopen(cls.base + '/api/health', timeout=1)
                break
            except Exception:
                if cls.process.poll() is not None:
                    cls.log.seek(0)
                    raise RuntimeError(cls.log.read())
                time.sleep(.1)
        else:
            raise RuntimeError('Server startup timed out')
        cls.playwright = sync_playwright().start()
        options = {'headless': True}
        if os.environ.get('CHROMIUM_PATH'):
            options['executable_path'] = os.environ['CHROMIUM_PATH']
        cls.browser = cls.playwright.chromium.launch(**options)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.process.terminate()
        cls.process.wait(timeout=10)
        cls.log.close()
        cls.temp.cleanup()

    def setUp(self):
        self.context = self.browser.new_context()
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def wait_value(self, expression):
        for _ in range(100):
            try:
                if self.page.evaluate(expression):
                    return
            except Error as error:
                if 'Execution context was destroyed' not in str(error):
                    raise
            self.page.wait_for_timeout(100)
        self.fail('Condition not reached: ' + expression)

    def test_account_sync_and_user_scoped_storage(self):
        self.page.goto(self.base, wait_until='domcontentloaded')
        self.page.get_by_role('button', name='Tài khoản', exact=True).click()
        self.page.get_by_label('Email', exact=True).fill('browser@example.com')
        self.page.get_by_label('Mật khẩu (ít nhất 12 ký tự)', exact=True).fill('Browser-password-123')
        self.page.get_by_role('button', name='Tạo tài khoản', exact=True).click()
        self.wait_value('Boolean(window.__CH_USER)')
        result = self.page.evaluate('''async () => {
          const {enqueue,sync}=await import('/src/modules/sync.js');
          await enqueue({id:crypto.randomUUID(),lessonId:'b1-1',blocks:['b1-1-block-0'],score:70});
          await sync();return await (await fetch('/api/progress')).json();
        }''')
        self.assertEqual(result[0]['state']['score'], 70)
        self.page.reload(wait_until='domcontentloaded')
        self.wait_value("Object.keys(JSON.parse(localStorage.getItem('chieng.user.'+window.__CH_USER+'.progress')||'{}')).length > 0")
        self.page.get_by_role('button', name='Tài khoản', exact=True).click()
        self.page.get_by_role('button', name='Đăng xuất', exact=True).click()
        self.wait_value('!window.__CH_USER')
        self.assertIsNone(self.page.evaluate("JSON.parse(localStorage.getItem('hanyu.progress')||'null')"))

    def test_signed_in_offline_reload_keeps_queue_owner(self):
        self.page.goto(self.base + '/#/b1/1', wait_until='domcontentloaded')
        response = self.page.request.post(self.base + '/api/auth/register', data={
            'email': 'offline@example.com', 'password': 'Offline-password-123'})
        self.assertEqual(response.status, 200)
        owner = response.json()['user']['id']
        self.page.reload(wait_until='domcontentloaded')
        self.wait_value('Boolean(window.__CH_USER)')
        self.page.locator('#go-test').wait_for()
        self.page.evaluate('''async () => {
          const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Service worker not ready')),15000))]);
          const paths=['/data/js/b1.js','/data/js/b1-chars.js','/data/js/b1-tts.js',
                       '/data/js/games-b1.js','/data/js/hsk-idx.js','/data/js/py.js',
                       '/data/js/py-tts.js','/data/js/py-tts-h.js'];
          await new Promise((resolve,reject)=>{setTimeout(()=>reject(new Error('Offline package download timed out')),20000);const channel=new MessageChannel();
            channel.port1.onmessage=e=>{if(e.data.error)reject(new Error(e.data.error));
              else if(e.data.done===e.data.total)resolve();};
            registration.active.postMessage({type:'DOWNLOAD',version:'0123456789abcdef01234567',paths},[channel.port2]);});
        }''')
        self.context.set_offline(True)
        self.page.reload(wait_until='domcontentloaded')
        self.page.locator('#go-test').wait_for()
        self.assertEqual(self.page.evaluate('window.__CH_USER'), owner)
        self.page.evaluate('''async()=>{const {enqueue}=await import('/src/modules/sync.js');
          await enqueue({id:crypto.randomUUID(),lessonId:'b1-1',blocks:['b1-1-block-2'],score:73});}''')
        self.context.set_offline(False)
        self.page.evaluate("async()=>{const {sync}=await import('/src/modules/sync.js');await sync();}")
        state = self.page.request.get(self.base + '/api/progress').json()
        self.assertEqual(state[0]['state']['score'], 73)
        self.assertTrue(state[0]['state']['done']['b1-1-block-2'])

    def test_accessibility_home_and_lesson(self):
        axe = (ROOT / 'node_modules/axe-core/axe.min.js').read_text()
        for route in ['/', '/#/b1/1']:
            self.page.goto(self.base + route, wait_until='domcontentloaded')
            self.page.locator('.book' if route == '/' else '#go-test').first.wait_for()
            self.page.evaluate(axe)
            result = self.page.evaluate("async () => await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa']}})")
            failures = [{"id": v['id'], "nodes": [n['target'] for n in v['nodes']]}
                        for v in result['violations'] if v['impact'] in ['critical', 'serious']]
            self.assertEqual(failures, [], route)

    def test_real_server_media_range_and_private_paths(self):
        response = self.page.request.get(self.base + '/audio/b1/01-1.mp3', headers={'Range': 'bytes=0-99'})
        self.assertEqual(response.status, 206)
        self.assertEqual(len(response.body()), 100)
        for path in ['/.env', '/.git/config', '/server/index.mjs', '/.local/db/PG_VERSION']:
            self.assertEqual(self.page.request.get(self.base + path).status, 404)

    def test_offline_shell_lesson_and_audio(self):
        self.page.goto(self.base + '/#/b1/1', wait_until='domcontentloaded')
        self.page.locator('#go-test').wait_for()
        self.page.evaluate('navigator.serviceWorker.ready')
        paths = ['/audio/b1/01-1.mp3', '/data/js/b1.js', '/data/js/b1-chars.js',
                 '/data/js/b1-tts.js', '/data/js/games-b1.js', '/data/js/hsk-idx.js',
                 '/data/js/py.js', '/data/js/py-tts.js', '/data/js/py-tts-h.js']
        self.page.evaluate('''async paths => {
          const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Service worker not ready')),15000))]);
          await new Promise((resolve,reject)=>{
            const channel=new MessageChannel();channel.port1.onmessage=e=>{
              if(e.data.error)reject(new Error(e.data.error));
              else if(e.data.done===e.data.total)resolve();
            };
            registration.active.postMessage({type:'DOWNLOAD',version:'0123456789abcdef01234567',paths},[channel.port2]);
          });
        }''', paths)
        self.context.set_offline(True)
        self.page.reload(wait_until='domcontentloaded')
        self.page.locator('#go-test').wait_for()
        self.assertEqual(self.page.locator('.lhead h1').inner_text(), '你好')
        duration = self.page.evaluate('''async()=>{const a=new Audio('/audio/b1/01-1.mp3');
          await new Promise((resolve,reject)=>{a.onloadedmetadata=resolve;a.onerror=reject;a.load()});return a.duration;}''')
        self.assertGreater(duration, 0)
        self.context.set_offline(False)
