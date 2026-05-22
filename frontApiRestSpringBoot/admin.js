let authHeader      = null;
let currentUser     = null;
let currentSection  = 'home';
let confirmCallback = null;

// ════════════════ TEMA ════════════════

const THEMES = [
    { id: 'light', label: 'Modo claro',  icon: '☀️' },
    { id: 'dark',  label: 'Modo oscuro', icon: '🌙' }
];

function getCurrentTheme() {
    return localStorage.getItem('planup-theme') || 'light';
}

function applyTheme(themeId) {
    document.documentElement.setAttribute('data-theme', themeId);
    localStorage.setItem('planup-theme', themeId);
    const meta   = THEMES.find(t => t.id === themeId) || THEMES[0];
    const iconEl = document.getElementById('hw-theme-icon');
    const nameEl = document.getElementById('hw-theme-name');
    if (iconEl) iconEl.textContent = meta.icon;
    if (nameEl) nameEl.textContent = meta.label;
}

function cycleTheme() {
    const cur  = getCurrentTheme();
    const idx  = THEMES.findIndex(t => t.id === cur);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
}

// ════════════════ RELOJ ════════════════

let homeClockInterval = null;

const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto',
                   'septiembre','octubre','noviembre','diciembre'];

function updateClock() {
    const now  = new Date();
    const h    = String(now.getHours()).padStart(2, '0');
    const m    = String(now.getMinutes()).padStart(2, '0');
    const s    = String(now.getSeconds()).padStart(2, '0');
    const timeEl = document.getElementById('hw-time');
    const dateEl = document.getElementById('hw-date');
    if (timeEl) timeEl.textContent = `${h}:${m}:${s}`;
    if (dateEl) dateEl.textContent =
        `${DAYS_ES[now.getDay()]}, ${now.getDate()} de ${MONTHS_ES[now.getMonth()]} de ${now.getFullYear()}`;
}

function startClock() {
    stopClock();
    updateClock();
    homeClockInterval = setInterval(updateClock, 1000);
}

function stopClock() {
    clearInterval(homeClockInterval);
    homeClockInterval = null;
}

// ════════════════ TIEMPO METEOROLÓGICO ════════════════

let weatherFetched = false;

function wmoEmoji(code) {
    if (code === 0)  return '☀️';
    if (code <= 2)   return '🌤️';
    if (code === 3)  return '☁️';
    if (code <= 48)  return '🌫️';
    if (code <= 55)  return '🌦️';
    if (code <= 65)  return '🌧️';
    if (code <= 77)  return '🌨️';
    if (code <= 82)  return '🌦️';
    if (code <= 86)  return '🌨️';
    return '⛈️';
}

function wmoDesc(code) {
    if (code === 0)  return 'Despejado';
    if (code <= 2)   return 'Parcialmente nublado';
    if (code === 3)  return 'Nublado';
    if (code <= 48)  return 'Niebla';
    if (code <= 55)  return 'Llovizna';
    if (code <= 65)  return 'Lluvia';
    if (code <= 77)  return 'Nieve';
    if (code <= 82)  return 'Chubascos';
    if (code <= 86)  return 'Nevada con viento';
    return 'Tormenta';
}

async function fetchWeather() {
    if (weatherFetched) return;
    const inner = document.getElementById('hw-weather-inner');
    if (!inner) return;

    if (!navigator.geolocation) {
        inner.innerHTML = `<div class="hw-weather-error">📍<span>Geolocalización no disponible</span></div>`;
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async ({ coords: { latitude: lat, longitude: lon } }) => {
            try {
                const [wRes, gRes] = await Promise.all([
                    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`),
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=es`)
                ]);
                const w    = await wRes.json();
                const g    = await gRes.json();
                const temp = Math.round(w.current.temperature_2m);
                const code = w.current.weather_code;
                const city = g.address?.city || g.address?.town || g.address?.municipality || g.address?.county || '';
                inner.innerHTML = `
                    <div class="hw-weather-icon">${wmoEmoji(code)}</div>
                    <div class="hw-temp">${temp}<span class="hw-temp-unit">°C</span></div>
                    <div class="hw-weather-desc">${wmoDesc(code)}</div>
                    ${city ? `<div class="hw-city">${esc(city)}</div>` : ''}`;
                weatherFetched = true;
            } catch (_) {
                inner.innerHTML = `<div class="hw-weather-error">⚠️<span>No se pudo cargar el tiempo</span></div>`;
            }
        },
        () => {
            const inner2 = document.getElementById('hw-weather-inner');
            if (inner2) inner2.innerHTML =
                `<div class="hw-weather-error">📍<span>Permite la ubicación para ver el tiempo</span></div>`;
        },
        { timeout: 10000 }
    );
}

// ════════════════ INICIO ════════════════

function loadHome() {
    const nameEl = document.getElementById('home-name');
    if (nameEl) nameEl.textContent = sessionStorage.getItem('fullname') || sessionStorage.getItem('user') || '—';
    applyTheme(getCurrentTheme());
    startClock();
    fetchWeather();
}

// ── Guard async ──────────────────────────────────────────
(async () => {
    const auth = sessionStorage.getItem('auth');
    const user = sessionStorage.getItem('user');

    if (!auth || !user) { window.location.replace('/index.html'); return; }

    try {
        const res = await fetch('/auth/me', { headers: { 'Authorization': auth } });
        if (res.status === 401) {
            sessionStorage.clear();
            window.location.replace('/index.html');
            return;
        }
        const info = await res.json();
        if (info.role !== 'ADMIN') {
            window.location.replace('/app.html');
            return;
        }
        authHeader  = auth;
        currentUser = user;
        sessionStorage.setItem('fullname', info.fullname || '');
        sessionStorage.setItem('email',    info.email    || '');
        document.getElementById('header-username').textContent = info.fullname || currentUser;
        document.documentElement.style.visibility = 'visible';
        switchTab('home');
    } catch (_) {
        window.location.replace('/index.html');
    }
})();

// ── API helper ───────────────────────────────────────────
function apiFetch(method, path, body) {
    const opts = {
        method,
        headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' }
    };
    if (body !== undefined) opts.body = JSON.stringify(body);
    return fetch(path, opts);
}

// ── Logout ───────────────────────────────────────────────
function doLogout() {
    sessionStorage.clear();
    window.location.replace('/index.html');
}

// ── Navegación por pestañas ──────────────────────────────
function switchTab(tab) {
    if (currentSection === 'home' && tab !== 'home') stopClock();
    currentSection = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.tab-btn[data-tab="${tab}"]`).classList.add('active');
    document.querySelectorAll('.app-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`section-${tab}`).classList.remove('hidden');
    if      (tab === 'home')       loadHome();
    else if (tab === 'users')      loadUsers();
    else                           loadCategories();
}

// ════════════════ USUARIOS ════════════════

async function loadUsers() {
    document.getElementById('user-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Cargando usuarios...</div>';
    const res = await apiFetch('GET', '/admin/users/');
    if (!res.ok) {
        document.getElementById('user-container').innerHTML =
            '<div class="empty-state"><div class="es-icon">⚠️</div><h3>Error al cargar usuarios</h3></div>';
        return;
    }
    renderUsers(await res.json());
}

const ROLE_META = {
    USER:   { label: 'USUARIO', cls: 'role-user' },
    GESTOR: { label: 'GESTOR',  cls: 'role-gestor' },
    ADMIN:  { label: 'ADMIN',   cls: 'role-admin' }
};

function renderUsers(users) {
    const countEl   = document.getElementById('user-count');
    const container = document.getElementById('user-container');
    countEl.innerHTML = `Usuarios <span class="count">· ${users.length}</span>`;
    if (users.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="es-icon">👥</div>
                <h3>Sin usuarios</h3>
                <p>Crea el primer usuario con el botón de arriba.</p>
            </div>`;
        return;
    }
    container.innerHTML = '<div class="item-list">' +
        users.map(u => buildUserCard(u)).join('') + '</div>';
}

function buildUserCard(u) {
    const rm = ROLE_META[u.role] || ROLE_META.USER;
    const isAdmin = u.role === 'ADMIN';
    const initials = (u.fullname || u.username || '?')
        .split(' ').slice(0, 2).map(w => w[0].toUpperCase()).join('');
    return `
    <div class="item-card user-card"
         data-id="${u.id}"
         data-username="${esc(u.username)}"
         data-email="${esc(u.email || '')}"
         data-fullname="${esc(u.fullname || '')}"
         data-role="${u.role}">
        <div class="user-info">
            <div class="user-avatar">${esc(initials)}</div>
            <div class="user-info-text">
                <div class="user-info-top">
                    <span class="user-info-name">${esc(u.fullname || u.username)}</span>
                    <span class="role-badge ${rm.cls}">${rm.label}</span>
                </div>
                <div class="user-info-sub"><b>@${esc(u.username)}</b>${u.email ? ' · ' + esc(u.email) : ''}</div>
            </div>
        </div>
        ${!isAdmin ? `
        <div class="item-actions">
            ${u.role === 'USER'   ? `<button class="btn btn-ghost btn-sm" onclick="promoteUser(${u.id})">⬆️ Gestor</button>` : ''}
            ${u.role === 'GESTOR' ? `<button class="btn btn-ghost btn-sm" onclick="demoteUser(${u.id})">⬇️ Usuario</button>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="openUserModal(this)">✏️ Editar</button>
            <button class="btn btn-danger btn-sm" onclick="askDeleteUser(this)">🗑️</button>
        </div>` : ''}
    </div>`;
}

function openUserModal(btn) {
    const isEdit = btn instanceof HTMLElement;
    document.getElementById('user-modal-title').textContent = isEdit ? 'Editar usuario' : 'Nuevo usuario';
    clearMsg('user-modal-error');

    const hint = document.getElementById('password-hint');
    if (isEdit) {
        const card = btn.closest('.user-card');
        document.getElementById('user-modal-id').value       = card.dataset.id;
        document.getElementById('user-modal-username').value = card.dataset.username;
        document.getElementById('user-modal-email').value    = card.dataset.email;
        document.getElementById('user-modal-fullname').value = card.dataset.fullname;
        document.getElementById('user-modal-password').value = '';
        hint.classList.remove('hidden');
    } else {
        document.getElementById('user-modal-id').value       = '';
        document.getElementById('user-modal-username').value = '';
        document.getElementById('user-modal-email').value    = '';
        document.getElementById('user-modal-fullname').value = '';
        document.getElementById('user-modal-password').value = '';
        hint.classList.add('hidden');
    }
    document.getElementById('user-modal').classList.remove('hidden');
    document.getElementById('user-modal-username').focus();
}

function closeUserModal() { document.getElementById('user-modal').classList.add('hidden'); }

async function saveUser() {
    const id       = document.getElementById('user-modal-id').value;
    const username = document.getElementById('user-modal-username').value.trim();
    const email    = document.getElementById('user-modal-email').value.trim();
    const fullname = document.getElementById('user-modal-fullname').value.trim();
    const password = document.getElementById('user-modal-password').value;

    if (!username) { showMsg('user-modal-error', 'El nombre de usuario es obligatorio.'); return; }
    if (!id && !password) { showMsg('user-modal-error', 'La contraseña es obligatoria para nuevos usuarios.'); return; }

    const body = {
        username,
        email:    email    || null,
        fullname: fullname || null,
        password: password || null
    };

    const res = id
        ? await apiFetch('PUT',  `/admin/users/${id}`, body)
        : await apiFetch('POST', '/admin/users/',       body);

    if (res.status === 409) {
        showMsg('user-modal-error', `El nombre de usuario "${username}" ya está en uso.`);
        return;
    }
    if (!res.ok) { showMsg('user-modal-error', 'Error al guardar. Inténtalo de nuevo.'); return; }

    closeUserModal();
    loadUsers();
}

function askDeleteUser(btn) {
    const card = btn.closest('.user-card');
    showConfirm(
        `¿Eliminar usuario "${card.dataset.username}"?`,
        'Esta acción no se puede deshacer.',
        async () => {
            await apiFetch('DELETE', `/admin/users/${card.dataset.id}`);
            loadUsers();
        }
    );
}

async function promoteUser(id) {
    const res = await apiFetch('POST', `/admin/users/${id}/promote`);
    if (!res.ok) { alert('No se pudo promover al usuario.'); return; }
    loadUsers();
}

async function demoteUser(id) {
    const res = await apiFetch('POST', `/admin/users/${id}/demote`);
    if (!res.ok) { alert('No se pudo rebajar al usuario.'); return; }
    loadUsers();
}

// ════════════════ CATEGORÍAS ════════════════

async function loadCategories() {
    document.getElementById('category-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Cargando categorías...</div>';
    const res = await apiFetch('GET', '/admin/categories/');
    renderCategories(res.ok ? await res.json() : []);
}

function renderCategories(categories) {
    const container = document.getElementById('category-container');
    if (categories.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="es-icon">📁</div>
                <h3>Sin categorías</h3>
                <p>Crea la primera categoría global con el botón de arriba.</p>
            </div>`;
        return;
    }
    container.innerHTML = '<div class="item-list">' + categories.map(cat => `
        <div class="item-card" data-id="${cat.id}" data-title="${esc(cat.title)}">
            <span class="item-category-label">${esc(cat.title)}</span>
            <div class="item-actions">
                <button class="btn btn-ghost btn-sm" onclick="openCategoryModal(this)">✏️ Editar</button>
                <button class="btn btn-danger btn-sm" onclick="askDeleteCategory(this)">🗑️</button>
            </div>
        </div>
    `).join('') + '</div>';
}

function openCategoryModal(btn) {
    const isEdit = btn instanceof HTMLElement;
    document.getElementById('category-modal-title').textContent = isEdit ? 'Editar categoría' : 'Nueva categoría';
    clearMsg('category-modal-error');
    if (isEdit) {
        const card = btn.closest('.item-card');
        document.getElementById('category-modal-id').value   = card.dataset.id;
        document.getElementById('category-modal-name').value = card.dataset.title;
    } else {
        document.getElementById('category-modal-id').value   = '';
        document.getElementById('category-modal-name').value = '';
    }
    document.getElementById('category-modal').classList.remove('hidden');
    document.getElementById('category-modal-name').focus();
}

function closeCategoryModal() { document.getElementById('category-modal').classList.add('hidden'); }

async function saveCategory() {
    const id    = document.getElementById('category-modal-id').value;
    const title = document.getElementById('category-modal-name').value.trim();
    if (!title) { showMsg('category-modal-error', 'El nombre es obligatorio.'); return; }
    const res = id
        ? await apiFetch('PUT',  `/admin/categories/${id}`, { title })
        : await apiFetch('POST', '/admin/categories/',       { title });
    if (res.status === 409) { showMsg('category-modal-error', `Ya existe una categoría con el nombre "${title}".`); return; }
    if (!res.ok)            { showMsg('category-modal-error', 'Error al guardar. Inténtalo de nuevo.'); return; }
    closeCategoryModal();
    loadCategories();
}

function askDeleteCategory(btn) {
    const card = btn.closest('.item-card');
    showConfirm(
        `¿Eliminar categoría "${card.dataset.title}"?`,
        'Las tareas que usen esta categoría quedarán sin categoría.',
        async () => { await apiFetch('DELETE', `/admin/categories/${card.dataset.id}`); loadCategories(); }
    );
}

// ════════════════ CONFIRM DIALOG ════════════════

function showConfirm(title, message, callback) {
    document.getElementById('confirm-title').textContent   = title;
    document.getElementById('confirm-message').textContent = message;
    confirmCallback = callback;
    document.getElementById('confirm-dialog').classList.remove('hidden');
}
function closeConfirm() {
    confirmCallback = null;
    document.getElementById('confirm-dialog').classList.add('hidden');
}
async function executeConfirm() {
    if (confirmCallback) await confirmCallback();
    closeConfirm();
}

// ── Helpers ──────────────────────────────────────────────
function showMsg(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.remove('hidden');
}
function clearMsg(id) { document.getElementById(id).classList.add('hidden'); }

function esc(s) {
    if (!s) return '';
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')
            .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// ════════════════ PERFIL ════════════════

function openProfileModal() {
    document.getElementById('profile-username').value         = sessionStorage.getItem('user')     || '';
    document.getElementById('profile-fullname').value         = sessionStorage.getItem('fullname') || '';
    document.getElementById('profile-new-password').value     = '';
    document.getElementById('profile-confirm-password').value = '';
    document.getElementById('profile-new-email').value        = '';
    document.getElementById('profile-current-email').textContent = sessionStorage.getItem('email') || '(sin email)';
    clearMsg('profile-error');
    clearMsg('profile-success');
    clearMsg('profile-email-error');
    clearMsg('profile-email-success');
    document.getElementById('profile-modal').classList.remove('hidden');
}

function closeProfileModal() {
    document.getElementById('profile-modal').classList.add('hidden');
}

async function saveProfile() {
    const fullname        = document.getElementById('profile-fullname').value.trim();
    const newPassword     = document.getElementById('profile-new-password').value;
    const confirmPassword = document.getElementById('profile-confirm-password').value;

    clearMsg('profile-error');
    clearMsg('profile-success');

    if (newPassword || confirmPassword) {
        if (newPassword !== confirmPassword) {
            showMsg('profile-error', 'Las contraseñas no coinciden.');
            return;
        }
        if (newPassword.length < 4) {
            showMsg('profile-error', 'La contraseña debe tener al menos 4 caracteres.');
            return;
        }
    }

    const body = { fullname: fullname || null, newPassword: newPassword || null, confirmPassword: confirmPassword || null };
    const res  = await apiFetch('PUT', '/user/profile', body);

    if (res.ok) {
        const updated = await res.json();
        if (newPassword) {
            const username = sessionStorage.getItem('user');
            authHeader = 'Basic ' + btoa(unescape(encodeURIComponent(username + ':' + newPassword)));
            sessionStorage.setItem('auth', authHeader);
        }
        sessionStorage.setItem('fullname', updated.fullname || '');
        document.getElementById('header-username').textContent = updated.fullname || sessionStorage.getItem('user');
        showMsg('profile-success', '¡Perfil actualizado!');
        document.getElementById('profile-new-password').value     = '';
        document.getElementById('profile-confirm-password').value = '';
    } else {
        const err = await res.json().catch(() => ({}));
        showMsg('profile-error', err.detail || 'Error al guardar los cambios.');
    }
}

async function sendEmailChange() {
    const newEmail = document.getElementById('profile-new-email').value.trim();
    clearMsg('profile-email-error');
    clearMsg('profile-email-success');

    if (!newEmail) { showMsg('profile-email-error', 'Introduce un email.'); return; }

    const res = await apiFetch('POST', '/user/request-email-change', { newEmail });
    if (res.ok) {
        showMsg('profile-email-success', 'Enlace enviado a ' + newEmail + '. Revisa tu bandeja de entrada.');
        document.getElementById('profile-new-email').value = '';
    } else {
        const err = await res.json().catch(() => ({}));
        showMsg('profile-email-error', err.detail || 'Error al solicitar el cambio de email.');
    }
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeUserModal();
        closeCategoryModal();
        closeConfirm();
        closeProfileModal();
    }
});
