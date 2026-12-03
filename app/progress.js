'use strict';

window.ChiEngProgress = (() => {
  const edition = document.querySelector('meta[name="chieng-progress-edition"]').content;
  const status = document.getElementById('progress-status');
  const summary = document.getElementById('import-summary');
  const importButton = document.getElementById('import-progress');
  const editionSelect = document.getElementById('progress-edition');
  const exportButton = document.getElementById('guest-export');
  const fileInput = document.getElementById('progress-file');
  function guest() {
    const data = store.get('progress', {});
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  }
  let session = null;
  let dbPromise;
  let selectedFile = null;
  let displayedEmail = null;
  function showImportFor(email) {
    displayedEmail = email;
    document.getElementById('progress-import').hidden = !email || email !== session?.email;
  }
  editionSelect.value = edition;

  function message(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  function database() {
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      const open = indexedDB.open('chieng-progress-v1', 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore('items', { keyPath: ['account', 'key'] });
        open.result.createObjectStore('queue', { keyPath: ['account', 'operation_id'] });
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => resolve(open.result);
    }).catch(error => { dbPromise = null; throw error; });
    return dbPromise;
  }

  function result(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Cached items and their unsent operations always commit in the same IndexedDB transaction.
  async function persist(account, items, pending, acknowledged) {
    const db = await database();
    const tx = db.transaction(['items', 'queue'], 'readwrite', { durability: 'strict' });
    const finished = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
    const cache = tx.objectStore('items');
    const queue = tx.objectStore('queue');
    for (const op of pending) queue.put({ ...op, account });
    for (const op of acknowledged) queue.delete([account, op.operation_id]);
    // Callbacks keep all reads and writes inside the active transaction.
    const merged = new Map();
    for (const item of items) merged.set(item.key, progressModel.merge(merged.get(item.key), item));
    for (const item of merged.values()) {
      const read = cache.get([account, item.key]);
      read.onsuccess = () => cache.put({ ...progressModel.merge(read.result, item), account });
    }
    await finished;
  }

  async function list(name, account, limit) {
    const db = await database();
    const records = db.transaction(name).objectStore(name);
    const range = IDBKeyRange.bound([account, ''], [account, '\uffff']);
    return result(records.getAll(range, limit));
  }

  function apply(s, items) {
    if (s !== session) return;
    for (const item of items) {
      const merged = progressModel.merge(s.items.get(item.key), item);
      s.items.set(item.key, merged);
      const [version, lesson, block] = item.key.split('/');
      if (version !== edition) continue;
      const target = prog[lesson] ||= { done: {}, sc: {}, test: null };
      if (block === 'test') target.test = merged.score;
      else {
        if (merged.done) target.done[block] = 1;
        if (merged.score !== null) target.sc[block] = merged.score;
      }
    }
  }

  function refreshView() {
    if (S.view === 'home') {
      const level = LEVELS.find(level => level.id === S.level);
      document.querySelectorAll('#books .book').forEach((book, index) => {
        const code = level.id + level.books[index];
        const bar = book.querySelector('.bar i');
        if (bar && S.books[code]) bar.style.width = bookPct(code, S.books[code]) + '%';
      });
      if (S.book && document.getElementById('blist')) renderBookList();
    }
    if (S.view !== 'lesson') return;
    const record = P(S.book, S.lesson.num);
    document.querySelectorAll('.blk[data-bi]').forEach(block => {
      if (!record.done[block.dataset.bi]) return;
      const tick = block.querySelector('.tick');
      if (tick) { tick.classList.add('on'); tick.innerHTML = IC.check; }
      document.querySelector(`.toc [data-go="${block.dataset.bi}"]`)?.classList.add('done');
    });
    const test = document.getElementById('go-test');
    if (test && record.test !== null) test.textContent = 'Kiểm tra cuối bài · ' + record.test + '%';
  }

  function snapshot() {
    return progressModel.snapshot(selectedFile?.progress || guest(), editionSelect.value);
  }
  function guestChanged() {
    exportButton.hidden = Boolean(session) || !Object.keys(guest()).length;
    if (!session) return;
    const { items, skipped } = snapshot();
    summary.textContent = `${session.email} · ${items.length} mục có thể nhập · ${skipped} mục ngoài phạm vi đồng bộ.`;
    importButton.disabled = !items.length;
  }

  async function send(s, operations) {
    const response = await fetch('/api/progress', {
      method: operations ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(15000),
      headers: { 'X-Progress-Account': s.account, ...(operations && { 'Content-Type': 'application/json' }) },
      body: operations && JSON.stringify({ version: 1, operations }),
    });
    if (!response.ok) {
      const error = new Error('Sync failed');
      error.status = response.status;
      error.code = (await response.json().catch(() => ({}))).code;
      error.retryAfter = Number(response.headers.get('Retry-After'));
      throw error;
    }
    return response.json();
  }

  function retry(s, seconds) {
    clearTimeout(s.timer);
    s.timer = setTimeout(() => sync(s), seconds * 1000);
  }

  function sync(s) {
    if (!s || s !== session) return;
    if (s.syncing) { s.again = true; return; }
    clearTimeout(s.timer);
    s.syncing = true;
    (async () => {
      let response;
      do {
        s.again = false;
        await s.writing;
        if (s !== session) return;
        const batch = (await list('queue', s.account, 20)).map(({ account, ...op }) => op);
        if (!batch.length && response && !s.again) break;
        response = await send(s, batch.length ? batch : undefined);
        if (s !== session) return;
        await persist(s.account, response.items, [], batch);
        if (s !== session) return;
        const run = s.importRun;
        for (const receipt of response.receipts) {
          if (run?.ids.delete(receipt.operation_id)) {
            if (receipt.duplicate) run.duplicates++;
            else run.accepted++;
          }
        }
        if (run && !run.ids.size) {
          summary.textContent = `${s.email} · Đã ghi nhận ${run.accepted} thao tác mới · ${run.duplicates} thao tác trùng · ${run.skipped} mục ngoài phạm vi.`;
          s.importRun = null;
          importButton.disabled = false;
        }
        apply(s, response.items);
        refreshView();
        if (!batch.length && !s.again) break;
      } while (s === session);
      if (s === session) {
        s.delay = 2;
        if (!document.hidden) retry(s, 60);
        message(s.unsaved.length ? 'Chưa ghi được hàng đợi trên thiết bị.' : 'Tiến độ đã đồng bộ.');
      }
    })().catch(error => {
      if (s !== session) return;
      if (error.status === 401 || error.code === 'account_changed') {
        message('Phiên đồng bộ đã thay đổi. Đang kiểm tra tài khoản.');
        window.dispatchEvent(new Event('chieng-session-check'));
        return;
      }
      if (error.status === 400 || error.status === 409) {
        message('Server từ chối thao tác. Hàng đợi được giữ trên thiết bị để kiểm tra.');
        return;
      }
      message('Tiến độ đang chờ đồng bộ. Hệ thống sẽ thử lại.');
      retry(s, error.retryAfter || s.delay);
      s.delay = Math.min(60, s.delay * 2);
    }).finally(() => {
      s.syncing = false;
      if (s === session && s.again) { s.again = false; sync(s); }
    });
  }

  function enqueue(s, operations) {
    if (!operations.length) return;
    apply(s, operations);
    s.unsaved.push(...operations);
    message('Đang lưu tiến độ…');
    savePending(s);
  }

  function savePending(s) {
    s.writing = s.writing.then(async () => {
      const batch = s.unsaved.slice();
      if (!batch.length) return;
      await persist(s.account, batch, batch, []);
      s.unsaved.splice(0, batch.length);
    }).then(() => { if (s === session) sync(s); }).catch(() => {
      if (s === session) message('Trình duyệt chưa lưu được tiến độ. Giữ tab mở để thử lại.');
      clearTimeout(s.saveTimer);
      s.saveTimer = setTimeout(() => savePending(s), 3000);
    });
  }

  function capture() {
    const s = session;
    if (!s || !S.lesson) return;
    const lesson = lkey(S.book, S.lesson.num);
    const { items } = progressModel.snapshot({ [lesson]: prog[lesson] }, edition);
    const changes = [];
    for (const item of items) {
      const previous = s.items.get(item.key);
      const next = progressModel.merge(previous, item);
      if (!previous || next.done !== previous.done || next.score !== previous.score)
        changes.push({ ...next, operation_id: crypto.randomUUID() });
    }
    apply(s, items);
    enqueue(s, changes);
  }

  function setAccount(account, email) {
    if ((account || null) === (session?.account || null)) {
      if (session) sync(session);
      return;
    }
    if (session) clearTimeout(session.timer);
    const s = account ? { account, email, items: new Map(), writing: Promise.resolve(), unsaved: [], delay: 2 } : null;
    session = s;
    showImportFor(displayedEmail);
    selectedFile = null;
    fileInput.value = '';
    editionSelect.value = edition;
    editionSelect.disabled = false;
    prog = s ? {} : guest();
    document.querySelectorAll('.ov').forEach(el => el.querySelector('[data-x]')?.click());
    if (S.view === 'lesson') openLesson(S.book, S.li);
    else refreshView();
    guestChanged();
    message('');
    if (s) {
      list('items', account).then(items => { apply(s, items); if (s === session) refreshView(); })
        .catch(() => { if (s === session) message('Chưa mở được bộ nhớ tiến độ.'); });
      sync(s);
    }
  }

  function sourceId() {
    let id = store.get('progress-source', null);
    if (!id) { id = crypto.randomUUID(); store.set('progress-source', id); }
    return id;
  }
  exportButton.onclick = () => {
    const file = new Blob([JSON.stringify({ version: 1, edition, source: sourceId(), progress: guest() })], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'chieng-tien-do-khach.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  editionSelect.onchange = guestChanged;
  fileInput.onchange = async () => {
    const s = session;
    selectedFile = null;
    const file = fileInput.files[0];
    editionSelect.disabled = Boolean(file);
    if (!file) return guestChanged();
    try {
      if (file.size > 1024 * 1024) throw new Error();
      const data = JSON.parse(await file.text());
      if (s !== session || file !== fileInput.files[0]) return;
      if (data.version !== 1 || !['demo-v1','sample-v1'].includes(data.edition) ||
          typeof data.source !== 'string' || data.source.length > 64 ||
          !data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) throw new Error();
      selectedFile = data;
      editionSelect.value = data.edition;
      guestChanged();
    } catch { importButton.disabled = true; summary.textContent = 'Tệp tiến độ không hợp lệ.'; }
  };
  importButton.onclick = async () => {
    const s = session;
    if (!s) return;
    const { items, skipped } = snapshot();
    const source = selectedFile?.source || sourceId();
    importButton.disabled = true;
    try {
      // The same source and data yield the same operation across retries and devices.
      const ops = await Promise.all(items.map(async item => {
        const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256',
          new TextEncoder().encode(JSON.stringify([1, source, item]))));
        bytes[6] = (bytes[6] & 15) | 128;
        bytes[8] = (bytes[8] & 63) | 128;
        const hex = [...bytes.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('');
        const id = [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
        return { ...item, operation_id: id, source: 'guest_import' };
      }));
      if (s !== session) return;
      s.importRun = { ids: new Set(ops.map(op => op.operation_id)), accepted: 0, duplicates: 0, skipped };
      enqueue(s, ops);
      refreshView();
      summary.textContent = `${s.email} · Đã chọn nhập ${ops.length} mục. Theo dõi trạng thái đồng bộ trên trang.`;
    } catch { if (s === session) { importButton.disabled = false; message('Không thể chuẩn bị lần nhập.'); } }
  };
  window.addEventListener('online', () => sync(session));
  window.addEventListener('focus', () => sync(session));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(session); });
  guestChanged();
  return { hasAccount: () => Boolean(session), setAccount, capture, guestChanged, showImportFor };
})();
