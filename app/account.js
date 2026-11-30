'use strict';

(function setupAccounts() {
  if (location.protocol === 'file:') return;

  const launcher = document.getElementById('account-button');
  const dialog = document.getElementById('account-dialog');
  const form = document.getElementById('account-form');
  const submit = document.getElementById('account-submit');
  const message = document.getElementById('account-message');
  const settings = document.getElementById('account-settings');
  const field = (name) => form.elements.namedItem(name);
  const links = dialog.querySelectorAll('[data-account-mode]');

  const modes = {
    'sign-in': { title: 'Đăng nhập', fields: ['email', 'password'], action: 'Đăng nhập' },
    register: { title: 'Tạo tài khoản', fields: ['email', 'password'], action: 'Gửi mã đăng ký' },
    confirm: { title: 'Xác nhận email', fields: ['email', 'code'], action: 'Xác nhận' },
    forgot: { title: 'Quên mật khẩu', fields: ['email'], action: 'Gửi mã khôi phục' },
    reset: { title: 'Đặt lại mật khẩu', fields: ['email', 'code', 'password'], action: 'Lưu mật khẩu mới' },
    profile: { title: 'Hồ sơ của bạn', fields: [], action: 'Lưu hồ sơ' },
  };
  let currentUser = null;
  let currentMode = 'sign-in';
  let busy = false;

  function feedback(text = '') {
    message.textContent = text;
    message.hidden = !text;
  }

  function showMode(name, text) {
    currentMode = name;
    const mode = modes[name];
    document.getElementById('account-heading').textContent = mode.title;
    submit.textContent = mode.action;
    field('password').value = '';
    field('code').value = '';
    field('password').autocomplete = name === 'sign-in' ? 'current-password' : 'new-password';
    field('password').minLength = name === 'sign-in' ? 1 : 12;
    for (const group of form.querySelectorAll('[data-field]')) {
      const visible = mode.fields.includes(group.dataset.field);
      group.hidden = !visible;
      const input = field(group.dataset.field);
      input.disabled = !visible;
      input.required = visible;
    }
    const profile = name === 'profile';
    settings.hidden = !profile;
    for (const input of settings.querySelectorAll('input')) input.disabled = !profile;
    if (profile) {
      document.getElementById('account-email').textContent = currentUser.email;
      field('displayName').value = currentUser.displayName;
      field('timeZone').value = currentUser.timeZone;
      field('dailyGoal').value = currentUser.dailyGoal;
    }
    for (const link of links) {
      const target = link.dataset.accountMode;
      link.hidden = profile ? target !== 'sign-out' : target === 'sign-out' || target === name;
    }
    feedback(text);
  }

  async function request(path, method = 'GET', data) {
    const response = await fetch(path, {
      method,
      cache: 'no-store',
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!response.ok) {
      const info = await response.json().catch(() => ({}));
      const error = new Error(info.message || 'Dịch vụ tài khoản tạm thời không khả dụng.');
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function updateStatus() {
    const result = await request('/api/auth/status');
    currentUser = result.user;
    launcher.textContent = currentUser ? 'Hồ sơ' : 'Tài khoản';
    launcher.hidden = false;
  }

  async function perform(action) {
    if (busy) return;
    busy = true;
    submit.disabled = true;
    for (const link of links) link.disabled = true;
    try {
      await action();
    } catch (error) {
      if (error.status === 401 && currentMode === 'profile') {
        currentUser = null;
        launcher.textContent = 'Tài khoản';
        showMode('sign-in', 'Phiên đã hết hạn. Vui lòng đăng nhập lại.');
      } else {
        feedback(error.message);
      }
    } finally {
      busy = false;
      submit.disabled = false;
      for (const link of links) link.disabled = false;
    }
  }

  launcher.addEventListener('click', () => perform(async () => {
    showMode(currentUser ? 'profile' : 'sign-in');
    dialog.showModal();
    await updateStatus();
    showMode(currentUser ? 'profile' : 'sign-in');
  }));
  document.getElementById('account-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    field('password').value = '';
    field('code').value = '';
    if (!currentUser) field('email').value = '';
  });

  for (const link of links) {
    link.onclick = () => {
      const target = link.dataset.accountMode;
      if (target !== 'sign-out') return showMode(target);
      return perform(async () => {
        await request('/api/auth/sign-out', 'POST');
        currentUser = null;
        field('email').value = '';
        launcher.textContent = 'Tài khoản';
        showMode('sign-in', 'Đã đăng xuất.');
      });
    };
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    perform(async () => {
      const mode = currentMode;
      if (mode === 'profile') {
        const result = await request('/api/profile', 'PATCH', {
          displayName: field('displayName').value,
          timeZone: field('timeZone').value,
          dailyGoal: field('dailyGoal').valueAsNumber,
        });
        currentUser = result.user;
        showMode('profile', 'Đã lưu hồ sơ.');
        return;
      }

      const payload = Object.fromEntries(modes[mode].fields.map((name) => [name, field(name).value]));
      field('password').value = '';
      field('code').value = '';
      const result = await request(`/api/auth/${mode}`, 'POST', payload);
      if (mode === 'register') return showMode('confirm', 'Nếu có thể đăng ký bằng email này, bạn sẽ nhận mã xác nhận.');
      if (mode === 'forgot') return showMode('reset', 'Nếu email có tài khoản, bạn sẽ nhận mã khôi phục.');
      if (mode === 'reset') return showMode('sign-in', 'Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.');
      currentUser = result.user;
      launcher.textContent = 'Hồ sơ';
      showMode('profile');
    });
  });

  updateStatus().catch(() => {}); // A static or offline package still supports guest learning.
})();
