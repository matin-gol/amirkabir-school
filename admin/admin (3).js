/*
 * admin.js - پنل مدیریت هنرستان
 *
 * پیش از اتصال:
 * 1) مقدار API_BASE_URL را با آدرس پایه API دوستتان جایگزین کنید.
 * 2) مسیرهای API_ENDPOINTS را مطابق مسیرهای واقعی بک‌اند تنظیم کنید.
 * 3) قرارداد پاسخ‌ها و فیلدها باید با توضیحات انتهای فایل هماهنگ باشد.
 *
 * امنیت:
 * این کد توکن ورود را در localStorage ذخیره نمی‌کند.
 * پیشنهاد: بک‌اند پس از ورود، کوکی نشست HttpOnly + Secure + SameSite صادر کند.
 */

(() => {
  'use strict';

  // =========================================================
  // تنظیمات اتصال به API - فقط این قسمت را با اطلاعات دوستتان هماهنگ کنید
  // =========================================================

  const API_BASE_URL = 'https://YOUR-API-DOMAIN.example.com';

  const API_ENDPOINTS = {
    login: '/api/auth/login',
    session: '/api/auth/me',
    logout: '/api/auth/logout',
    // مسیر پیشنهادی برای ثبت یک‌باره نام، نشانی و تلفن هنرستان
    initialSetup: '/api/admin/site/initial-setup',

    // اطلاعات تک‌بخشی
    identity: '/api/admin/site/identity',
    about: '/api/admin/site/about',
    contact: '/api/admin/site/contact',
    footer: '/api/admin/site/footer',

    // فهرست‌هایی که افزودن/ویرایش/حذف دارند
    majors: '/api/admin/majors',
    detectives: '/api/admin/detectives',
    staff: '/api/admin/staff',
    news: '/api/admin/news'
  };

  // اگر بک‌اند از کوکی نشست استفاده می‌کند، همین مقدار مناسب است.
  // اگر دوستتان روش احراز هویت دیگری ساخته، باید این بخش مطابق آن تغییر کند.
  const REQUEST_CREDENTIALS = 'include';

  // =========================================================
  // ابزارهای عمومی
  // =========================================================

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const loginScreen = $('#login-screen');
  const dashboard = $('#admin-dashboard');
  const setupScreen = $('#initial-setup-screen');
  const setupForm = $('#initial-setup-form');
  const setupMessage = $('#setup-message');
  const loginForm = $('#admin-login-form');
  const loginMessage = $('#login-message');
  const globalMessage = $('#global-message');

  const collectionNames = ['majors', 'detectives', 'staff', 'news'];
  const singleNames = ['identity', 'about', 'contact', 'footer'];

  const panelTitles = {
    'panel-overview': 'نمای کلی',
    'panel-identity': 'اطلاعات اصلی هنرستان',
    'panel-about': 'معرفی هنرستان',
    'panel-majors': 'رشته‌ها',
    'panel-detectives': 'کارآگاه‌های هنرستان',
    'panel-staff': 'کارکنان',
    'panel-news': 'اخبار و اطلاعیه‌ها',
    'panel-contact': 'اطلاعات تماس',
    'panel-footer': 'پابرگ سایت'
  };

  let messageTimer = null;
  let currentData = {
    majors: [],
    detectives: [],
    staff: [],
    news: []
  };

  function apiUrl(path) {
    const base = API_BASE_URL.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${cleanPath}`;
  }

  async function apiRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');

    let body = options.body;
    if (body !== undefined && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(body);
    }

    const response = await fetch(apiUrl(path), {
      ...options,
      body,
      headers,
      credentials: REQUEST_CREDENTIALS
    });

    const contentType = response.headers.get('content-type') || '';
    let result = null;

    if (contentType.includes('application/json')) {
      result = await response.json();
    } else {
      const text = await response.text();
      result = text ? { message: text } : null;
    }

    if (!response.ok) {
      const errorMessage =
        result?.message ||
        result?.error ||
        `خطای سرور (${response.status})`;

      if (response.status === 401) {
        showLogin('نشست شما معتبر نیست. لطفاً دوباره وارد شوید.');
      }

      throw new Error(errorMessage);
    }

    return result;
  }

  function showLogin(message = '') {
    if (loginScreen) loginScreen.hidden = false;
    if (setupScreen) setupScreen.hidden = true;
    if (dashboard) dashboard.hidden = true;
    if (loginMessage) loginMessage.textContent = message;
  }

  function showInitialSetup(message = '') {
    if (loginScreen) loginScreen.hidden = true;
    if (setupScreen) setupScreen.hidden = false;
    if (dashboard) dashboard.hidden = true;
    if (setupMessage) setupMessage.textContent = message;
  }

  function showDashboard() {
    if (loginScreen) loginScreen.hidden = true;
    if (setupScreen) setupScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    if (loginMessage) loginMessage.textContent = '';
    if (setupMessage) setupMessage.textContent = '';
  }

  function showMessage(message, type = 'success') {
    if (!globalMessage) return;

    globalMessage.textContent = message;
    globalMessage.hidden = false;
    globalMessage.style.borderColor = type === 'error' ? '#e8caca' : '#d7e9e1';
    globalMessage.style.color = type === 'error' ? '#9f3030' : '#176b50';
    globalMessage.style.background = type === 'error' ? '#fff4f4' : '#f0f8f4';

    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      globalMessage.hidden = true;
    }, 5000);
  }

  function setButtonBusy(button, busy, busyText = 'در حال انجام...') {
    if (!button) return;

    if (busy) {
      button.dataset.originalText = button.textContent;
      button.textContent = busyText;
      button.disabled = true;
    } else {
      button.textContent = button.dataset.originalText || button.textContent;
      button.disabled = false;
      delete button.dataset.originalText;
    }
  }

  function formToObject(form) {
    const data = {};
    const formData = new FormData(form);

    for (const [key, value] of formData.entries()) {
      data[key] = typeof value === 'string' ? value.trim() : value;
    }

    $$('input[type="checkbox"]', form).forEach((checkbox) => {
      data[checkbox.name] = checkbox.checked;
    });

    return data;
  }

  function fillForm(form, data = {}) {
    if (!form || !data || typeof data !== 'object') return;

    for (const element of form.elements) {
      if (!element.name) continue;

      if (element.type === 'checkbox') {
        element.checked = Boolean(data[element.name]);
      } else if (data[element.name] !== undefined && data[element.name] !== null) {
        element.value = data[element.name];
      }
    }
  }

  function normalizeList(payload) {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
  }

  function normalizeObject(payload) {
    if (!payload || typeof payload !== 'object') return {};
    if (payload.data && typeof payload.data === 'object') return payload.data;
    return payload;
  }

  function formatCount(value) {
    return new Intl.NumberFormat('fa-IR').format(value);
  }

  // =========================================================
  // ورود، بررسی نشست و خروج
  // =========================================================

  async function handleLogin(event) {
    event.preventDefault();

    const submitButton = $('button[type="submit"]', loginForm);
    const values = formToObject(loginForm);

    if (!values.username || !values.password) {
      loginMessage.textContent = 'نام کاربری و رمز عبور را وارد کنید.';
      return;
    }

    setButtonBusy(submitButton, true, 'در حال بررسی...');

    try {
      await apiRequest(API_ENDPOINTS.login, {
        method: 'POST',
        body: {
          username: values.username,
          password: values.password
        }
      });

      // سرور باید نشست امن را در کوکی HttpOnly قرار دهد.
      // سپس نشست را بررسی می‌کنیم.
      await verifySession();
      loginForm.reset();
      showMessage('با موفقیت وارد پنل مدیریت شدید.');
    } catch (error) {
      loginMessage.textContent = error.message || 'ورود انجام نشد.';
    } finally {
      setButtonBusy(submitButton, false);
    }
  }

  async function verifySession() {
    const sessionPayload = await apiRequest(API_ENDPOINTS.session, { method: 'GET' });
    const session = normalizeObject(sessionPayload);

    // سرور مرجع نهایی وضعیت راه‌اندازی است؛ اگر false باشد، داشبورد باز نمی‌شود.
    if (session.setupCompleted === false) {
      showInitialSetup();
      return;
    }

    if (session.setupCompleted !== true) {
      throw new Error('پاسخ API باید شامل مقدار بولی setupCompleted باشد.');
    }

    showDashboard();
    await loadAllAdminData();
  }

  async function handleInitialSetup(event) {
    event.preventDefault();
    if (!setupForm) return;

    const button = $('button[type="submit"]', setupForm);
    const values = formToObject(setupForm);
    if (!values.schoolName || !values.address || !values.phone) {
      setupMessage.textContent = 'هر سه فیلد را تکمیل کنید.';
      return;
    }

    setButtonBusy(button, true, 'در حال ذخیره...');
    setupMessage.textContent = '';

    try {
      await apiRequest(API_ENDPOINTS.initialSetup, { method: 'POST', body: values });
      // پس از ثبت، وضعیت را دوباره از سرور می‌خوانیم؛ به پاسخ فرم اعتماد نمی‌کنیم.
      const sessionPayload = await apiRequest(API_ENDPOINTS.session, { method: 'GET' });
      const session = normalizeObject(sessionPayload);
      if (session.setupCompleted !== true) {
        throw new Error('سرور هنوز تکمیل راه‌اندازی را تأیید نکرده است.');
      }
      showDashboard();
      await loadAllAdminData();
      showMessage('اطلاعات اولیه هنرستان ذخیره شد.');
    } catch (error) {
      setupMessage.textContent = error.message || 'ذخیره اطلاعات اولیه انجام نشد.';
    } finally {
      setButtonBusy(button, false);
    }
  }

  async function handleLogout() {
    const button = $('#logout-button');
    setButtonBusy(button, true, 'در حال خروج...');

    try {
      await apiRequest(API_ENDPOINTS.logout, { method: 'POST' });
    } catch (error) {
      // حتی اگر درخواست خروج به سرور نرسد، رابط کاربری بسته می‌شود.
      console.warn('درخواست خروج به سرور کامل نشد:', error);
    } finally {
      setButtonBusy(button, false);
      showLogin('از حساب مدیریت خارج شدید.');
    }
  }

  // =========================================================
  // ناوبری پنل و منوی موبایل
  // =========================================================

  function openPanel(panelId) {
    const target = document.getElementById(panelId);
    if (!target) return;

    $$('[data-panel]').forEach((panel) => {
      const active = panel.id === panelId;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });

    $$('.nav-item[data-target]').forEach((button) => {
      button.classList.toggle('active', button.dataset.target === panelId);
    });

    const title = $('#current-panel-title');
    if (title) title.textContent = panelTitles[panelId] || 'پنل مدیریت';

    $('#admin-sidebar')?.classList.remove('open');
    $('#sidebar-toggle')?.setAttribute('aria-expanded', 'false');
  }

  function setupNavigation() {
    $$('.nav-item[data-target]').forEach((button) => {
      button.addEventListener('click', () => openPanel(button.dataset.target));
    });

    const toggle = $('#sidebar-toggle');
    const sidebar = $('#admin-sidebar');

    toggle?.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (event) => {
      if (window.innerWidth > 800 || !sidebar?.classList.contains('open')) return;
      if (sidebar.contains(event.target) || toggle?.contains(event.target)) return;

      sidebar.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  }

  // =========================================================
  // فرم‌های اطلاعات تک‌بخشی
  // =========================================================

  async function loadSingleResource(resource) {
    const form = $(`#${resource}-form`);
    if (!form) return;

    const payload = await apiRequest(API_ENDPOINTS[resource], { method: 'GET' });
    const data = normalizeObject(payload);

    if (resource === 'identity') {
      fillForm(form, {
        schoolName: data.schoolName,
        logoUrl: data.logoUrl,
        heroImageUrl: data.heroImageUrl,
        heroDescription: data.heroDescription,
        heroButtonText: data.heroButtonText
      });
    } else {
      fillForm(form, data);
    }
  }

  async function saveSingleResource(form) {
    const resource = form.dataset.resource;
    const button = $('button[type="submit"]', form);

    setButtonBusy(button, true, 'در حال ذخیره...');

    try {
      const data = formToObject(form);

      await apiRequest(API_ENDPOINTS[resource], {
        method: 'PUT',
        body: data
      });

      showMessage('اطلاعات با موفقیت ذخیره شد.');
    } catch (error) {
      showMessage(error.message || 'ذخیره اطلاعات انجام نشد.', 'error');
    } finally {
      setButtonBusy(button, false);
    }
  }

  // =========================================================
  // مدیریت فهرست‌ها: رشته، کارآگاه، کارکنان و اخبار
  // =========================================================

  function resourceLabel(resource) {
    return {
      majors: 'رشته',
      detectives: 'مورد',
      staff: 'کارمند',
      news: 'خبر'
    }[resource] || 'مورد';
  }

  function createManagedCard(resource, item) {
    const card = document.createElement('article');
    card.className = 'overview-card';
    card.style.minHeight = 'auto';
    card.style.gap = '10px';

    const title = document.createElement('strong');
    title.style.fontSize = '1rem';
    title.style.color = 'var(--navy)';
    title.textContent = item.title || item.name || 'بدون عنوان';

    const description = document.createElement('p');
    description.style.margin = '0';
    description.style.color = 'var(--muted)';
    description.style.fontSize = '.85rem';
    description.textContent = item.description || item.role || item.date || '';

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.flexWrap = 'wrap';
    actions.style.gap = '8px';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'button button-secondary';
    editButton.textContent = 'ویرایش';
    editButton.addEventListener('click', () => {
      const form = $(`#${resource}-form`);
      fillForm(form, item);
      form.elements.id.value = item.id ?? '';
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstInput = $('input:not([type="hidden"]), textarea', form);
      firstInput?.focus();
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button';
    deleteButton.style.color = '#a83232';
    deleteButton.style.borderColor = '#edcccc';
    deleteButton.style.background = '#fff7f7';
    deleteButton.textContent = 'حذف';
    deleteButton.addEventListener('click', async () => {
      if (item.id === undefined || item.id === null) {
        showMessage('شناسه این مورد از سرور دریافت نشده است.', 'error');
        return;
      }

      if (!window.confirm(`آیا از حذف این ${resourceLabel(resource)} مطمئن هستید؟`)) {
        return;
      }

      deleteButton.disabled = true;

      try {
        await apiRequest(`${API_ENDPOINTS[resource]}/${encodeURIComponent(item.id)}`, {
          method: 'DELETE'
        });
        await loadCollection(resource);
        showMessage('مورد انتخاب‌شده حذف شد.');
      } catch (error) {
        deleteButton.disabled = false;
        showMessage(error.message || 'حذف انجام نشد.', 'error');
      }
    });

    actions.append(editButton, deleteButton);
    card.append(title);

    if (description.textContent) card.append(description);
    card.append(actions);

    return card;
  }

  async function loadCollection(resource) {
    const payload = await apiRequest(API_ENDPOINTS[resource], { method: 'GET' });
    const items = normalizeList(payload);
    currentData[resource] = items;

    const list = $(`#${resource}-list`);
    if (list) {
      list.replaceChildren();

      if (items.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = `هنوز ${resourceLabel(resource)}ی ثبت نشده است.`;
        list.append(empty);
      } else {
        items.forEach((item) => list.append(createManagedCard(resource, item)));
      }
    }

    const total = $(`#${resource}-total`);
    if (total) total.textContent = `${formatCount(items.length)} مورد`;

    const count = $(`#count-${resource}`);
    if (count) count.textContent = formatCount(items.length);
  }

  async function saveCollectionItem(form) {
    const resource = form.dataset.resource;
    const data = formToObject(form);
    const itemId = data.id;
    delete data.id;

    const button = $('button[type="submit"]', form);
    setButtonBusy(button, true, 'در حال ذخیره...');

    try {
      if (itemId) {
        await apiRequest(`${API_ENDPOINTS[resource]}/${encodeURIComponent(itemId)}`, {
          method: 'PUT',
          body: data
        });
        showMessage('اطلاعات با موفقیت ویرایش شد.');
      } else {
        await apiRequest(API_ENDPOINTS[resource], {
          method: 'POST',
          body: data
        });
        showMessage('مورد جدید با موفقیت ثبت شد.');
      }

      form.reset();
      if (form.elements.id) form.elements.id.value = '';
      await loadCollection(resource);
    } catch (error) {
      showMessage(error.message || 'ذخیره مورد انجام نشد.', 'error');
    } finally {
      setButtonBusy(button, false);
    }
  }

  function setupForms() {
    singleNames.forEach((resource) => {
      const form = $(`#${resource}-form`);
      form?.addEventListener('submit', (event) => {
        event.preventDefault();
        saveSingleResource(form);
      });
    });

    collectionNames.forEach((resource) => {
      const form = $(`#${resource}-form`);
      form?.addEventListener('submit', (event) => {
        event.preventDefault();
        saveCollectionItem(form);
      });

      form?.addEventListener('reset', () => {
        // پاک شدن شناسه باعث می‌شود ثبت بعدی، مورد جدید باشد.
        setTimeout(() => {
          if (form.elements.id) form.elements.id.value = '';
        }, 0);
      });
    });
  }

  // =========================================================
  // دریافت اطلاعات اولیه داشبورد
  // =========================================================

  async function loadAllAdminData() {
    const tasks = [
      ...singleNames.map((resource) => loadSingleResource(resource)),
      ...collectionNames.map((resource) => loadCollection(resource))
    ];

    const results = await Promise.allSettled(tasks);
    const failed = results.filter((result) => result.status === 'rejected');

    if (failed.length) {
      console.error('برخی اطلاعات پنل بارگذاری نشدند:', failed);
      showMessage(
        'ورود انجام شد، اما دریافت بعضی اطلاعات ناموفق بود. مسیرها و پاسخ API را بررسی کنید.',
        'error'
      );
    }
  }

  // =========================================================
  // شروع
  // =========================================================

  function validateConfiguration() {
    if (!API_BASE_URL || API_BASE_URL.includes('YOUR-API-DOMAIN')) {
      console.warn(
        'آدرس API هنوز تنظیم نشده است. مقدار API_BASE_URL را در ابتدای admin.js وارد کنید.'
      );
      return false;
    }
    return true;
  }

  async function initialize() {
    setupNavigation();
    setupForms();

    if (!loginForm) return;

    loginForm.addEventListener('submit', handleLogin);
    setupForm?.addEventListener('submit', handleInitialSetup);
    $('#logout-button')?.addEventListener('click', handleLogout);
    $('#setup-logout-button')?.addEventListener('click', handleLogout);

    if (!validateConfiguration()) {
      showLogin('آدرس API هنوز توسط برنامه‌نویس تنظیم نشده است.');
      return;
    }

    try {
      await verifySession();
    } catch {
      showLogin();
    }
  }

  document.addEventListener('DOMContentLoaded', initialize);
})();


/*
 * قرارداد موردنیاز بک‌اند (پیشنهادی؛ مسیرها در API_ENDPOINTS قابل تغییرند):
 *
 * POST /api/auth/login
 *   ورودی JSON: { "username": "...", "password": "..." }
 *   خروجی: پاسخ موفق + کوکی نشست HttpOnly
 *
 * GET /api/auth/me
 *   اگر نشست معتبر باشد: 200 و اطلاعات مدیر به همراه setupCompleted: true/false
 *   اگر معتبر نباشد: 401
 *   نمونه: { "id": 1, "username": "admin", "setupCompleted": false }
 *
 * POST /api/admin/site/initial-setup
 *   فقط مدیرِ واردشده و فقط تا زمانی که setupCompleted=false است مجاز باشد.
 *   ورودی JSON: { "schoolName": "...", "address": "...", "phone": "..." }
 *   سرور باید این سه مقدار را در پایگاه داده ذخیره و setupCompleted را اتمیک true کند.
 *   درخواست‌های بعدی به این مسیر باید رد شوند؛ بررسی صرفاً در فرانت‌اند کافی نیست.
 *
 * POST /api/auth/logout
 *   نشست را در سرور باطل و کوکی را پاک کند.
 *
 * برای identity / about / contact / footer:
 *   GET  مسیر       -> یک شیء JSON
 *   PUT  مسیر       -> ذخیره/جایگزینی اطلاعات
 *
 * برای majors / detectives / staff / news:
 *   GET    مسیر       -> آرایه یا { "items": [...] }
 *   POST   مسیر       -> ساخت مورد جدید
 *   PUT    مسیر/:id   -> ویرایش مورد
 *   DELETE مسیر/:id   -> حذف مورد
 *
 * هر مورد فهرستی باید حداقل id یکتا داشته باشد و معمولاً شامل این فیلدهاست:
 * { id, title, description, imageUrl }
 *
 * فیلدهای اختصاصی:
 * - staff: role
 * - news: date, published
 *
 * نکات امنیتی مهم برای بک‌اند:
 * - رمز عبور فقط سمت سرور و به‌صورت هش‌شده نگهداری شود.
 * - دسترسی تمام مسیرهای /api/admin/* با مجوز مدیر بررسی شود.
 * - کوکی نشست HttpOnly, Secure, SameSite مناسب داشته باشد.
 * - اگر فرانت‌اند و API روی دامنه‌های متفاوت‌اند، CORS با credentials
 *   و تنظیمات کوکی باید درست پیکربندی شوند.
 * - برای درخواست‌های تغییردهنده داده، محافظت CSRF در نظر گرفته شود.
 *
 * این فایل فرض می‌کند API از JSON استفاده می‌کند و نشست را با کوکی نگه می‌دارد.
 * اگر دوستتان قرارداد متفاوتی ساخته، فقط تنظیمات و توابع درخواست/ورود باید
 * مطابق قرارداد واقعی او تنظیم شوند.
 */
