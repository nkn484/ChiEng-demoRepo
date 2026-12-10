"""Kiểm thử hành vi demo trước khi migration; không sửa dữ liệu người dùng."""
import functools
import http.server
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class DemoBaseline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(
            ('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(ROOT)))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}'
        cls.playwright = sync_playwright().start()
        options = {'headless': True}
        if os.environ.get('CHROMIUM_PATH'):
            options['executable_path'] = os.environ['CHROMIUM_PATH']
        cls.browser = cls.playwright.chromium.launch(**options)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.context = self.browser.new_context()
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        # Font bên ngoài không phải điều kiện để học; kiểm thử fallback offline.
        self.page.route('https://fonts.googleapis.com/**', lambda route: route.abort())
        self.page.route('https://fonts.gstatic.com/**', lambda route: route.abort())

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [], 'Uncaught JavaScript errors')

    def open_lesson(self, book=1):
        self.page.goto(f'{self.base}/#/b{book}/1', wait_until='domcontentloaded')
        self.page.locator('#go-test').wait_for()
        self.assertTrue(self.page.locator('.lhead h1').inner_text())
        self.assertGreater(self.page.locator('[data-bi]').count(), 0)

    def test_catalog_and_hsk(self):
        self.page.goto(self.base, wait_until='domcontentloaded')
        self.page.wait_for_function("document.querySelectorAll('.book:not([disabled])').length === 4")
        self.assertEqual(self.page.title(), 'Hán ngữ tự học')
        self.assertEqual(self.page.locator('.lrow').count(), 11)
        self.page.wait_for_function('window.__HD && window.__HD.hsk')

    def test_representative_lesson_in_each_book(self):
        for book in range(1, 5):
            with self.subTest(book=book):
                self.open_lesson(book)
                self.page.goto('about:blank')

    def test_flashcards(self):
        self.open_lesson()
        self.page.locator('#go-cards').click()
        self.assertTrue(self.page.get_by_role('button', name='Đã nhớ', exact=True).is_visible())
        self.page.get_by_role('button', name='Đã nhớ', exact=True).click()
        self.assertTrue(self.page.get_by_role('button', name='Chưa nhớ', exact=True).is_visible())

    def test_preference_survives_reload(self):
        self.open_lesson()
        toggle = self.page.locator('#t-py')
        before = toggle.get_attribute('aria-pressed')
        toggle.click()
        after = toggle.get_attribute('aria-pressed')
        self.assertNotEqual(before, after)
        self.page.reload(wait_until='domcontentloaded')
        self.page.locator('#go-test').wait_for()
        self.assertEqual(self.page.locator('#t-py').get_attribute('aria-pressed'), after)

    def test_audio_and_help(self):
        self.open_lesson()
        duration = self.page.evaluate('''async () => {
            const a = new Audio('/audio/b1/01-1.mp3');
            await new Promise((resolve, reject) => {
                a.onloadedmetadata = resolve; a.onerror = reject; a.load();
            }); return a.duration;
        }''')
        self.assertGreater(duration, 0)
        response = self.page.request.get(self.base + '/HUONG-DAN-SU-DUNG.html')
        self.assertEqual(response.status, 200)
        self.assertIn('text/html', response.headers['content-type'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
