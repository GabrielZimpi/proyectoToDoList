let authHeader      = null;
let currentUser     = null;
let currentRole     = null;
let currentSection  = 'home';
let confirmCallback = null;
let allTasks        = [];
let sortDir         = 'asc';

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
    const meta  = THEMES.find(t => t.id === themeId) || THEMES[0];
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

const PRIORITY_ORDER = { URGENTE: 0, IMPORTANTE: 1, REALIZABLE: 2, OPCIONAL: 3 };
const PROGRESS_ORDER = { PENDIENTE: 0, EN_PROGRESO: 1, PARCIALMENTE_COMPLETADA: 2, COMPLETADA: 3 };

function applySort(dir) {
    if (dir !== undefined) sortDir = dir;
    renderTasks(allTasks);
}

function getSortedTasks(tasks) {
    const field = document.getElementById('sort-field')?.value || '';
    if (!field) return tasks;
    const d = sortDir === 'asc' ? 1 : -1;
    return [...tasks].sort((a, b) => {
        let cmp = 0;
        if (field === 'title') {
            cmp = (a.title || '').localeCompare(b.title || '', 'es', { sensitivity: 'base' }) * d;
        } else if (field === 'createdAt') {
            cmp = (new Date(a.createdAt) - new Date(b.createdAt)) * d;
        } else if (field === 'deadline') {
            const da = a.deadline ? new Date(a.deadline) : null;
            const db = b.deadline ? new Date(b.deadline) : null;
            if (da === null && db === null) cmp = 0;
            else if (da === null) cmp = 1;
            else if (db === null) cmp = -1;
            else cmp = (da - db) * d;
        } else if (field === 'priority') {
            cmp = ((PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99)) * d;
        } else if (field === 'progress') {
            cmp = ((PROGRESS_ORDER[a.progress] ?? 99) - (PROGRESS_ORDER[b.progress] ?? 99)) * d;
        }
        if (cmp === 0) {
            cmp = (a.title || '').localeCompare(b.title || '', 'es', { sensitivity: 'base' });
        }
        return cmp;
    });
}

// ── Guard nivel 2 (async) ────────────────────────────────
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

        if (info.role === 'ADMIN') {
            window.location.replace('/admin.html');
            return;
        }

        authHeader  = auth;
        currentUser = user;
        currentRole = info.role; // 'USER' or 'GESTOR'
        sessionStorage.setItem('role',     currentRole);
        sessionStorage.setItem('fullname', info.fullname || '');
        sessionStorage.setItem('email',    info.email    || '');

        document.getElementById('header-username').textContent = info.fullname || currentUser;
        const roleBadge = document.getElementById('header-role-badge');
        if (currentRole === 'GESTOR') {
            roleBadge.textContent = 'GESTOR';
            roleBadge.className   = 'role-badge role-gestor';
        } else {
            roleBadge.textContent = 'USUARIO';
            roleBadge.className   = 'role-badge role-user';
        }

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
    document.querySelector('.app-main').classList.toggle('app-main--wide', tab === 'calendar' || tab === 'stats');
    if      (tab === 'home')       loadHome();
    else if (tab === 'tasks')      loadTasks();
    else if (tab === 'tags')       loadTagSection();
    else if (tab === 'categories') loadCategorySection();
    else if (tab === 'calendar')   loadCalendar();
    else if (tab === 'search')     document.getElementById('search-input').focus();
    else if (tab === 'stats')      loadStatistics();
}

// ════════════════ TAREAS ════════════════

async function loadTasks() {
    document.getElementById('task-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Cargando tareas...</div>';
    const res = await apiFetch('GET', '/task/');
    if (res.status === 404 || res.status === 200) {
        renderTasks(res.status === 200 ? await res.json() : []);
    } else {
        document.getElementById('task-container').innerHTML =
            '<div class="empty-state"><div class="es-icon">⚠️</div>' +
            '<h3>Error al cargar</h3><p>Inténtalo de nuevo más tarde.</p></div>';
    }
}

function renderTasks(tasks) {
    allTasks = tasks;
    const sorted    = getSortedTasks(tasks);
    const countEl   = document.getElementById('task-count');
    const container = document.getElementById('task-container');
    countEl.innerHTML = tasks.length === 0
        ? 'Mis tareas'
        : `Mis tareas <span class="count">· ${tasks.length}</span>`;
    if (tasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="es-icon">✅</div>
                <h3>¡Todo al día!</h3>
                <p>No tienes tareas pendientes. Pulsa <strong>"＋ Nueva tarea"</strong> para añadir una.</p>
            </div>`;
        return;
    }
    container.innerHTML = '<div class="task-list">' + sorted.map(buildTaskCard).join('') + '</div>';
}

const PRIORITY_META = {
    URGENTE:    { cls: 'pr-urgente',    label: '🔴 Urgente' },
    IMPORTANTE: { cls: 'pr-importante', label: '🟠 Importante' },
    REALIZABLE: { cls: 'pr-realizable', label: '🟢 Realizable' },
    OPCIONAL:   { cls: 'pr-opcional',   label: '⚪ Opcional' }
};

const PROGRESS_META = {
    PENDIENTE:               { pct: 0,   label: '⏳ Pendiente' },
    EN_PROGRESO:             { pct: 33,  label: '🔄 En progreso' },
    PARCIALMENTE_COMPLETADA: { pct: 66,  label: '📊 Parcial' },
    COMPLETADA:              { pct: 100, label: '✅ Completada' }
};

function buildTaskCard(t) {
    const dl  = t.deadline ? new Date(t.deadline) : null;
    const now = new Date();
    let deadlineBadge = '';
    if (dl) {
        const diffMs = dl - now;
        const days   = Math.ceil(diffMs / 86400000);
        let cls, label;
        if (diffMs < 0)     { cls = 'dl-overdue'; label = 'Vencida'; }
        else if (days <= 2) { cls = 'dl-soon';    label = days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `${days} días`; }
        else                { cls = 'dl-ok';      label = `${days} días`; }
        deadlineBadge = `<span class="deadline-badge ${cls}">⏰ ${label}</span>`;
    }
    const pm            = PRIORITY_META[t.priority] || PRIORITY_META.REALIZABLE;
    const priorityBadge = `<span class="priority-badge ${pm.cls}">${pm.label}</span>`;
    const prog          = PROGRESS_META[t.progress] || PROGRESS_META.PENDIENTE;
    const progressBar   = `
        <div class="task-progress-wrap">
            <span class="task-progress-label">${prog.label}</span>
            <div class="progress-bar-track">
                <div class="progress-bar-fill" style="width:${prog.pct}%"></div>
            </div>
        </div>`;
    const createdStr    = new Date(t.createdAt).toLocaleDateString('es-ES');
    const dlStr         = dl ? dl.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—';
    const updatedStr    = t.updatedAt
        ? new Date(t.updatedAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })
        : null;
    const descHtml      = t.description ? `<p class="task-description">${esc(t.description)}</p>` : '';
    const categoryHtml  = t.categories && t.categories.length > 0
        ? `<div class="task-category">${t.categories.map(c => esc(c.title)).join(' · ')}</div>`
        : '';
    const tagsHtml      = t.tags && t.tags.length > 0
        ? `<div class="task-tags">${t.tags.map(tag => `<span class="task-tag">#${esc(tag.name)}</span>`).join('')}</div>`
        : '';
    return `
    <div class="task-card">
        ${categoryHtml}
        <div class="task-card-header">
            <span class="task-title">${esc(t.title)}</span>
            <div class="task-actions">
                <button class="btn btn-ghost btn-sm" onclick="openEditModal(${t.id})">✏️ Editar</button>
                <button class="btn btn-danger btn-sm" onclick="askDeleteTask(${t.id})">🗑️</button>
            </div>
        </div>
        ${descHtml}
        <div class="task-meta">
            ${deadlineBadge}
            ${priorityBadge}
            <span>📅 ${dlStr}</span>
            <span>✏️ ${updatedStr ?? '—'}</span>
            <span>🕐 ${createdStr}</span>
            ${progressBar}
        </div>
        ${tagsHtml}
    </div>`;
}

async function openCreateModal() {
    document.getElementById('modal-title').textContent   = 'Nueva tarea';
    document.getElementById('modal-id').value            = '';
    document.getElementById('modal-task-title').value    = '';
    document.getElementById('modal-task-desc').value     = '';
    document.getElementById('modal-task-notes').value    = '';
    document.getElementById('modal-task-deadline').value = '';
    document.getElementById('modal-task-priority').value = 'REALIZABLE';
    document.getElementById('modal-task-progress').value = 'PENDIENTE';
    clearMsg('modal-error');
    const [cats, tags] = await Promise.all([fetchCategories(), fetchTags()]);
    buildCategoryPicker(cats, []);
    buildTagPicker(tags, []);
    document.getElementById('task-modal').classList.remove('hidden');
    document.getElementById('modal-task-title').focus();
}

async function openEditModal(id) {
    document.getElementById('modal-title').textContent = 'Editar tarea';
    document.getElementById('modal-id').value          = id;
    clearMsg('modal-error');
    document.getElementById('task-modal').classList.remove('hidden');
    const [taskRes, cats, tags] = await Promise.all([
        apiFetch('GET', `/task/${id}`),
        fetchCategories(),
        fetchTags()
    ]);
    if (!taskRes.ok) { showMsg('modal-error', 'No se pudo cargar la tarea.'); return; }
    const t = await taskRes.json();
    document.getElementById('modal-task-title').value    = t.title       || '';
    document.getElementById('modal-task-desc').value     = t.description || '';
    document.getElementById('modal-task-notes').value    = t.notes       || '';
    document.getElementById('modal-task-deadline').value = t.deadline ? t.deadline.substring(0, 16) : '';
    document.getElementById('modal-task-priority').value = t.priority || 'REALIZABLE';
    document.getElementById('modal-task-progress').value = t.progress || 'PENDIENTE';
    buildCategoryPicker(cats, t.categories ? t.categories.map(c => c.id) : []);
    buildTagPicker(tags, t.tags ? t.tags.map(tag => tag.id) : []);
}

function closeModal() { document.getElementById('task-modal').classList.add('hidden'); }

async function saveTask() {
    const id          = document.getElementById('modal-id').value;
    const title       = document.getElementById('modal-task-title').value.trim();
    const description = document.getElementById('modal-task-desc').value.trim();
    const notes       = document.getElementById('modal-task-notes').value.trim();
    const dlRaw       = document.getElementById('modal-task-deadline').value;
    const priority    = document.getElementById('modal-task-priority').value;
    const progress    = document.getElementById('modal-task-progress').value;
    const categoryIds = Array.from(
        document.querySelectorAll('#modal-task-categories .tag-pill.selected')
    ).map(el => parseInt(el.dataset.categoryId));
    const tagIds      = Array.from(
        document.querySelectorAll('#modal-task-tags .tag-pill.selected')
    ).map(el => parseInt(el.dataset.tagId));

    if (!title) { showMsg('modal-error', 'El título es obligatorio.'); return; }

    const deadline = dlRaw ? dlRaw + ':00' : null;
    const body     = { title, description, notes: notes || null, deadline, priority, progress, categoryIds, tagIds };

    const res = id
        ? await apiFetch('PUT',  `/task/${id}`, body)
        : await apiFetch('POST', '/task/',      body);

    if (!res.ok) { showMsg('modal-error', 'Error al guardar. Inténtalo de nuevo.'); return; }
    closeModal();
    if (currentSection === 'search')   doSearch();
    else if (currentSection === 'calendar') loadCalendar();
    else loadTasks();
}

function askDeleteTask(id) {
    showConfirm('¿Eliminar tarea?', 'Esta acción no se puede deshacer.', async () => {
        await apiFetch('DELETE', `/task/${id}`);
        if (currentSection === 'search')        doSearch();
        else if (currentSection === 'calendar') loadCalendar();
        else loadTasks();
    });
}

function buildCategoryPicker(categories, selectedIds) {
    const container = document.getElementById('modal-task-categories');
    if (categories.length === 0) {
        container.innerHTML = '<span class="tag-picker-empty">No hay categorías disponibles.</span>';
        return;
    }
    container.innerHTML = categories.map(c =>
        `<span class="tag-pill ${selectedIds.includes(c.id) ? 'selected' : ''}" data-category-id="${c.id}" onclick="this.classList.toggle('selected')">📁 ${esc(c.title)}</span>`
    ).join('');
}

function buildTagPicker(tags, selectedIds) {
    const container = document.getElementById('modal-task-tags');
    if (tags.length === 0) {
        container.innerHTML = '<span class="tag-picker-empty">No tienes etiquetas. Créalas en la sección Etiquetas.</span>';
        return;
    }
    container.innerHTML = tags.map(tag => `
        <button type="button"
                class="tag-pill ${selectedIds.includes(tag.id) ? 'selected' : ''}"
                data-tag-id="${tag.id}"
                onclick="this.classList.toggle('selected')">
            #${esc(tag.name)}
        </button>
    `).join('');
}

// ════════════════ CALENDARIO ════════════════

let calendarTasks   = [];
let calViewYear     = null;
let calViewMonth    = null;
let calSelectedDate = null;

const CAL_MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

function calTodayStr() {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
}

function calDeadlineStr(task) {
    if (!task.deadline) return null;
    const d = new Date(task.deadline);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function calBuildTasksByDay() {
    const map = {};
    for (const t of calendarTasks) {
        const ds = calDeadlineStr(t);
        if (!ds) continue;
        if (!map[ds]) map[ds] = [];
        map[ds].push(t);
    }
    return map;
}

async function loadCalendar() {
    if (calViewYear === null) {
        const now = new Date();
        calViewYear     = now.getFullYear();
        calViewMonth    = now.getMonth();
        calSelectedDate = calTodayStr();
    }
    document.getElementById('cal-grid-wrap').innerHTML =
        '<div class="loading"><div class="spinner"></div></div>';
    const res = await apiFetch('GET', '/task/');
    calendarTasks = (res.status === 200) ? await res.json() : [];
    renderCalendar();
    renderCalendarStats();
    renderCalendarDayTasks(calSelectedDate || calTodayStr());
}

function renderCalendar() {
    const monthSel = document.getElementById('cal-month-select');
    const yearSel  = document.getElementById('cal-year-select');
    monthSel.innerHTML = CAL_MONTHS.map((m, i) =>
        `<option value="${i}"${i === calViewMonth ? ' selected' : ''}>${m}</option>`
    ).join('');
    const curYear = new Date().getFullYear();
    yearSel.innerHTML = Array.from({length: 11}, (_, i) => curYear - 5 + i).map(y =>
        `<option value="${y}"${y === calViewYear ? ' selected' : ''}>${y}</option>`
    ).join('');

    const tasksByDay  = calBuildTasksByDay();
    const todayS      = calTodayStr();
    const firstDow    = new Date(calViewYear, calViewMonth, 1).getDay();
    const startOffset = firstDow === 0 ? 6 : firstDow - 1; // lunes = 0 ... domingo = 6
    const lastDate    = new Date(calViewYear, calViewMonth + 1, 0).getDate();
    const prevLast    = new Date(calViewYear, calViewMonth, 0).getDate();

    let html = '<div class="cal-dow-strip">';
    ['L','M','X','J','V','S','D'].forEach(d => { html += `<div class="cal-dow">${d}</div>`; });
    html += '</div><div class="cal-grid">';

    for (let i = 0; i < startOffset; i++) {
        html += `<div class="cal-day cal-day-other-month"><span class="cal-day-num">${prevLast - startOffset + i + 1}</span></div>`;
    }

    for (let d = 1; d <= lastDate; d++) {
        const ds = `${calViewYear}-${String(calViewMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const isToday    = ds === todayS;
        const hasTasks   = !!tasksByDay[ds];
        const isSelected = ds === calSelectedDate;

        let cls = 'cal-day';
        if (isToday)    cls += ' cal-day-today';
        if (hasTasks)   cls += ' cal-day-has-tasks';
        if (isSelected) cls += ' cal-day-selected';
        if (hasTasks)   cls += ' cal-day-clickable';

        const onclick = hasTasks ? ` onclick="calSelectDay('${ds}')"` : '';
        html += `<div class="${cls}"${onclick}><span class="cal-day-num">${d}</span></div>`;
    }

    const trailing = (7 - ((startOffset + lastDate) % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
        html += `<div class="cal-day cal-day-other-month"><span class="cal-day-num">${i}</span></div>`;
    }

    html += '</div>';
    document.getElementById('cal-grid-wrap').innerHTML = html;
}

function renderCalendarStats() {
    const todayS = calTodayStr();
    const today  = new Date(todayS);
    let totalCount = 0;
    for (const t of calendarTasks) {
        if (!t.deadline) { totalCount++; continue; }
        const dl = new Date(t.deadline);
        if (new Date(dl.getFullYear(), dl.getMonth(), dl.getDate()) >= today) totalCount++;
    }
    document.getElementById('cal-total-count').textContent = totalCount;
}

function renderCalendarDayTasks(ds) {
    const tasksByDay = calBuildTasksByDay();
    const tasks      = tasksByDay[ds] || [];
    const todayS     = calTodayStr();
    const isToday    = ds === todayS;

    // Actualizar tarjeta de estadística superior
    document.getElementById('cal-selected-count').textContent = tasks.length;
    if (isToday) {
        document.getElementById('cal-selected-label').textContent = 'Tareas para hoy';
    } else {
        const [y, m, d] = ds.split('-');
        document.getElementById('cal-selected-label').textContent =
            `Tareas para ${d}/${m}/${y}`;
    }

    // Actualizar encabezado del listado
    const heading = document.getElementById('cal-day-heading');
    if (isToday) {
        heading.textContent = 'Tareas para hoy';
    } else {
        const [y, m, d] = ds.split('-').map(Number);
        const label = new Date(y, m - 1, d)
            .toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        heading.textContent = `Tareas para el ${label}`;
    }

    const container = document.getElementById('cal-day-tasks');
    if (tasks.length === 0) {
        container.innerHTML = '<p class="cal-no-tasks">No hay tareas para este día.</p>';
    } else {
        container.innerHTML = '<div class="task-list">' + tasks.map(buildTaskCard).join('') + '</div>';
    }
}

function calSelectDay(ds) {
    calSelectedDate = ds;
    renderCalendar();
    renderCalendarDayTasks(ds);
}

function calPrev() {
    if (calViewMonth === 0) { calViewMonth = 11; calViewYear--; }
    else calViewMonth--;
    renderCalendar();
}

function calNext() {
    if (calViewMonth === 11) { calViewMonth = 0; calViewYear++; }
    else calViewMonth++;
    renderCalendar();
}

function calGoTo() {
    calViewMonth = parseInt(document.getElementById('cal-month-select').value);
    calViewYear  = parseInt(document.getElementById('cal-year-select').value);
    renderCalendar();
}

// ════════════════ BÚSQUEDA ════════════════

async function doSearch() {
    const q = document.getElementById('search-input').value.trim();
    const container = document.getElementById('search-results');
    if (!q) {
        container.innerHTML = '<div class="empty-state" style="padding:2rem 1rem"><div class="es-icon">🔍</div><p>Introduce un término y pulsa <strong>Buscar</strong>.<br><span class="form-hint">Usa <code>#etiqueta</code> para buscar por tag.</span></p></div>';
        return;
    }
    container.innerHTML = '<div class="loading"><div class="spinner"></div><br>Buscando...</div>';
    const res = await apiFetch('GET', `/task/search?title=${encodeURIComponent(q)}`);
    if (!res.ok) {
        container.innerHTML = '<div class="empty-state"><div class="es-icon">⚠️</div><h3>Error al buscar</h3><p>Inténtalo de nuevo más tarde.</p></div>';
        return;
    }
    const tasks = await res.json();
    if (tasks.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="es-icon">🔍</div><h3>Sin resultados</h3><p>No se encontraron tareas para <strong>${esc(q)}</strong>.</p></div>`;
        return;
    }
    container.innerHTML =
        `<p class="search-result-count">${tasks.length} tarea${tasks.length !== 1 ? 's' : ''} encontrada${tasks.length !== 1 ? 's' : ''}</p>` +
        '<div class="task-list">' + tasks.map(buildTaskCard).join('') + '</div>';
}

async function doSearchFilter() {
    const priority = document.getElementById('search-priority').value;
    const progress = document.getElementById('search-progress').value;
    const container = document.getElementById('search-results');
    if (!priority && !progress) {
        container.innerHTML = '<div class="empty-state" style="padding:2rem 1rem"><div class="es-icon">🔍</div><p>Selecciona al menos una <strong>prioridad</strong> o un <strong>progreso</strong> para buscar.</p></div>';
        return;
    }
    container.innerHTML = '<div class="loading"><div class="spinner"></div><br>Buscando...</div>';
    const params = new URLSearchParams();
    if (priority) params.append('priority', priority);
    if (progress) params.append('progress', progress);
    const res = await apiFetch('GET', `/task/search/filter?${params}`);
    if (!res.ok) {
        container.innerHTML = '<div class="empty-state"><div class="es-icon">⚠️</div><h3>Error al buscar</h3><p>Inténtalo de nuevo más tarde.</p></div>';
        return;
    }
    const tasks = await res.json();
    if (tasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="es-icon">🔍</div><h3>Sin resultados</h3><p>No se encontraron tareas con los filtros seleccionados.</p></div>';
        return;
    }
    container.innerHTML =
        `<p class="search-result-count">${tasks.length} tarea${tasks.length !== 1 ? 's' : ''} encontrada${tasks.length !== 1 ? 's' : ''}</p>` +
        '<div class="task-list">' + tasks.map(buildTaskCard).join('') + '</div>';
}

// ════════════════ ETIQUETAS ════════════════

async function loadTagSection() {
    document.getElementById('tag-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Cargando etiquetas...</div>';
    renderTags(await fetchTags());
}

async function fetchTags() {
    const res = await apiFetch('GET', '/tag/');
    return res.ok ? await res.json() : [];
}

function renderTags(tags) {
    const container = document.getElementById('tag-container');
    if (tags.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="es-icon">🏷️</div>
                <h3>Sin etiquetas</h3>
                <p>Crea tu primera etiqueta para organizar tus tareas.</p>
            </div>`;
        return;
    }
    container.innerHTML = '<div class="item-list">' + tags.map(tag => `
        <div class="item-card" data-id="${tag.id}" data-name="${esc(tag.name)}">
            <span class="item-tag-label">${esc(tag.name)}</span>
            <div class="item-actions">
                <button class="btn btn-ghost btn-sm" onclick="openTagModal(this)">✏️ Editar</button>
                <button class="btn btn-danger btn-sm" onclick="askDeleteTag(this)">🗑️</button>
            </div>
        </div>
    `).join('') + '</div>';
}

function openTagModal(btn) {
    const isEdit = btn instanceof HTMLElement;
    document.getElementById('tag-modal-title').textContent = isEdit ? 'Editar etiqueta' : 'Nueva etiqueta';
    clearMsg('tag-modal-error');
    if (isEdit) {
        const card = btn.closest('.item-card');
        document.getElementById('tag-modal-id').value   = card.dataset.id;
        document.getElementById('tag-modal-name').value = card.dataset.name;
    } else {
        document.getElementById('tag-modal-id').value   = '';
        document.getElementById('tag-modal-name').value = '';
    }
    document.getElementById('tag-modal').classList.remove('hidden');
    document.getElementById('tag-modal-name').focus();
}

function closeTagModal() { document.getElementById('tag-modal').classList.add('hidden'); }

async function saveTag() {
    const id   = document.getElementById('tag-modal-id').value;
    const name = document.getElementById('tag-modal-name').value.trim();
    if (!name) { showMsg('tag-modal-error', 'El nombre es obligatorio.'); return; }
    const res = id
        ? await apiFetch('PUT',  `/tag/${id}`, { name })
        : await apiFetch('POST', '/tag/',       { name });
    if (res.status === 409) { showMsg('tag-modal-error', `Ya existe una etiqueta con el nombre "${name}".`); return; }
    if (!res.ok)            { showMsg('tag-modal-error', 'Error al guardar. Inténtalo de nuevo.'); return; }
    closeTagModal();
    loadTagSection();
}

function askDeleteTag(btn) {
    const card = btn.closest('.item-card');
    showConfirm(`¿Eliminar etiqueta #${card.dataset.name}?`,
                'Se eliminará de todas las tareas que la usen.',
                async () => { await apiFetch('DELETE', `/tag/${card.dataset.id}`); loadTagSection(); });
}

// ════════════════ CATEGORÍAS ════════════════

async function loadCategorySection() {
    const canManage = currentRole === 'GESTOR';
    // Mostrar/ocultar botón de crear y mensaje info según rol
    document.getElementById('btn-new-category').classList.toggle('hidden', !canManage);
    document.getElementById('category-info').classList.toggle('hidden', canManage);

    document.getElementById('category-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Cargando categorías...</div>';
    renderCategories(await fetchCategories(), canManage);
}

async function fetchCategories() {
    const path = currentRole === 'GESTOR' ? '/manager/categories/' : '/category/';
    const res = await apiFetch('GET', path);
    return res.ok ? await res.json() : [];
}

function renderCategories(categories, canManage) {
    const container = document.getElementById('category-container');
    if (categories.length === 0) {
        const msg = canManage
            ? 'Crea la primera categoría con el botón de arriba.'
            : 'Aún no hay categorías disponibles. Contacta con un gestor.';
        container.innerHTML = `
            <div class="empty-state">
                <div class="es-icon">📁</div>
                <h3>Sin categorías</h3>
                <p>${msg}</p>
            </div>`;
        return;
    }
    container.innerHTML = '<div class="item-list">' + categories.map(cat => `
        <div class="item-card" data-id="${cat.id}" data-title="${esc(cat.title)}">
            <span class="item-category-label">${esc(cat.title)}</span>
            ${canManage ? `
            <div class="item-actions">
                <button class="btn btn-ghost btn-sm" onclick="openCategoryModal(this)">✏️ Editar</button>
                <button class="btn btn-danger btn-sm" onclick="askDeleteCategory(this)">🗑️</button>
            </div>` : ''}
        </div>
    `).join('') + '</div>';
}

function openCategoryModal(btn) {
    const isEdit = btn instanceof HTMLElement;
    document.getElementById('category-modal-title').textContent = isEdit ? 'Editar categoría' : 'Nueva categoría';
    clearMsg('category-modal-error');
    if (isEdit) {
        const card = btn.closest('.item-card');
        document.getElementById('category-modal-id').value          = card.dataset.id;
        document.getElementById('category-modal-title-input').value = card.dataset.title;
    } else {
        document.getElementById('category-modal-id').value          = '';
        document.getElementById('category-modal-title-input').value = '';
    }
    document.getElementById('category-modal').classList.remove('hidden');
    document.getElementById('category-modal-title-input').focus();
}

function closeCategoryModal() { document.getElementById('category-modal').classList.add('hidden'); }

async function saveCategory() {
    const id    = document.getElementById('category-modal-id').value;
    const title = document.getElementById('category-modal-title-input').value.trim();
    if (!title) { showMsg('category-modal-error', 'El nombre es obligatorio.'); return; }
    const res = id
        ? await apiFetch('PUT',  `/manager/categories/${id}`, { title })
        : await apiFetch('POST', '/manager/categories/',       { title });
    if (res.status === 409) { showMsg('category-modal-error', `Ya existe una categoría con el nombre "${title}".`); return; }
    if (!res.ok)            { showMsg('category-modal-error', 'Error al guardar. Inténtalo de nuevo.'); return; }
    closeCategoryModal();
    loadCategorySection();
}

function askDeleteCategory(btn) {
    const card = btn.closest('.item-card');
    showConfirm(`¿Eliminar categoría "${card.dataset.title}"?`,
                'Las tareas de esta categoría quedarán sin categoría asignada.',
                async () => { await apiFetch('DELETE', `/manager/categories/${card.dataset.id}`); loadCategorySection(); });
}

// ════════════════ ESTADÍSTICAS ════════════════

let statsCharts        = {};
let statsMonthlyCharts = {};
let statsAllTasks      = [];
let statsDeadlineKeys  = [];
let statsSelectedMonth = null;

async function loadStatistics() {
    document.getElementById('stats-container').innerHTML =
        '<div class="loading"><div class="spinner"></div><br>Calculando estadísticas...</div>';
    const [taskRes, dashRes] = await Promise.all([
        apiFetch('GET', '/task/'),
        apiFetch('GET', '/dashboard')
    ]);
    const tasks     = taskRes.status === 200 ? await taskRes.json() : [];
    const dashboard = dashRes.ok ? await dashRes.json() : null;
    Object.values(statsCharts).forEach(c => c.destroy());
    Object.values(statsMonthlyCharts).forEach(c => c.destroy());
    statsCharts        = {};
    statsMonthlyCharts = {};
    statsAllTasks      = tasks;
    statsSelectedMonth = null;
    renderStatistics(tasks, dashboard);
}

function renderStatistics(tasks, dashboard) {
    const now = new Date();

    // ── Cómputo global ────────────────────────────────
    const byProgress = { PENDIENTE: 0, EN_PROGRESO: 0, PARCIALMENTE_COMPLETADA: 0, COMPLETADA: 0 };
    const byPriority = { URGENTE: 0, IMPORTANTE: 0, REALIZABLE: 0, OPCIONAL: 0 };
    let overdue = 0, withDeadline = 0, soonCount = 0, noDeadline = 0;
    const tasksByCreatedMonth  = {};
    const tasksByDeadlineMonth = {};

    for (const t of tasks) {
        byProgress[t.progress] = (byProgress[t.progress] || 0) + 1;
        byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
        if (t.deadline) {
            const dl = new Date(t.deadline);
            withDeadline++;
            if (dl < now && t.progress !== 'COMPLETADA') overdue++;
            if ((dl - now) / 86400000 <= 7 && dl >= now) soonCount++;
            const key = `${dl.getFullYear()}-${String(dl.getMonth() + 1).padStart(2, '0')}`;
            tasksByDeadlineMonth[key] = (tasksByDeadlineMonth[key] || 0) + 1;
        } else {
            noDeadline++;
        }
        if (t.createdAt) {
            const d   = new Date(t.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            tasksByCreatedMonth[key] = (tasksByCreatedMonth[key] || 0) + 1;
        }
    }

    const total          = tasks.length;
    const completionRate = total > 0 ? Math.round(byProgress.COMPLETADA / total * 100) : 0;

    // KPIs del dashboard (GET /dashboard): totalTasks, completed, overdue
    const kpiTotal     = dashboard ? dashboard.totalTasks : total;
    const kpiCompleted = dashboard ? dashboard.completed  : byProgress.COMPLETADA;
    const kpiOverdue   = dashboard ? dashboard.overdue    : overdue;

    // Últimos 12 meses (tareas creadas)
    const months12 = [];
    for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months12.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const months12Labels = months12.map(k => {
        const [y, m] = k.split('-');
        return CAL_MONTHS[parseInt(m) - 1].slice(0, 3) + ' \'' + y.slice(2);
    });
    const months12Data = months12.map(k => tasksByCreatedMonth[k] || 0);
    const months12Cumulative = months12.map(key => {
        const [y, m] = key.split('-').map(Number);
        const cutoff  = new Date(y, m, 1);
        return tasks.filter(t => t.createdAt && new Date(t.createdAt) < cutoff).length;
    });

    // Categorías (global)
    const catCount = {};
    for (const t of tasks) {
        for (const c of (t.categories || [])) catCount[c.title] = (catCount[c.title] || 0) + 1;
    }
    const catEntries = Object.entries(catCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

    // Tareas por mes de finalización (todos los meses + NONE)
    const deadlineMonthKeys = Object.keys(tasksByDeadlineMonth).sort();
    statsDeadlineKeys = [...deadlineMonthKeys, 'NONE'];
    const deadlineLabels = [
        ...deadlineMonthKeys.map(k => {
            const [y, m] = k.split('-');
            return CAL_MONTHS[parseInt(m) - 1].slice(0, 3) + ' \'' + y.slice(2);
        }),
        'Sin fecha'
    ];
    const deadlineCounts = [...deadlineMonthKeys.map(k => tasksByDeadlineMonth[k]), noDeadline];

    // Colores
    const priorityColors = ['#e04848', '#e87144', '#4eb5cd', '#9ca3af'];
    const progressColors = ['#d1d5db', '#e87144', '#4eb5cd', '#22c55e'];
    const barColors12    = months12Data.map((_, i) => i === 11 ? 'rgba(232,113,68,.85)' : 'rgba(78,181,205,.65)');
    const deadlineBarColors = () => statsDeadlineKeys.map(k =>
        k === statsSelectedMonth  ? 'rgba(232,113,68,.92)' :
        k === 'NONE'              ? 'rgba(22,49,76,.38)'   :
                                    'rgba(78,181,205,.65)'
    );

    // ── HTML ─────────────────────────────────────────
    document.getElementById('stats-container').innerHTML = `
    <!-- ══ BLOQUE 1: ESTADÍSTICAS TOTALES ══ -->
    <div class="stats-section-block">
        <div class="stats-header">
            <div>
                <div class="stats-section-eyebrow">Vista general</div>
                <h2>Estadísticas Totales</h2>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="loadStatistics()">↺ Actualizar</button>
        </div>

        <div class="stats-kpi-row">
            <div class="stats-kpi-card stats-kpi--navy">
                <div class="stats-kpi-value">${kpiTotal}</div>
                <div class="stats-kpi-label">Tareas totales</div>
            </div>
            <div class="stats-kpi-card stats-kpi--green">
                <div class="stats-kpi-value">${kpiCompleted}</div>
                <div class="stats-kpi-label">Completadas</div>
            </div>
            <div class="stats-kpi-card stats-kpi--orange">
                <div class="stats-kpi-value">${byProgress.EN_PROGRESO}</div>
                <div class="stats-kpi-label">En progreso</div>
            </div>
            <div class="stats-kpi-card stats-kpi--muted">
                <div class="stats-kpi-value">${byProgress.PENDIENTE}</div>
                <div class="stats-kpi-label">Pendientes</div>
            </div>
            <div class="stats-kpi-card stats-kpi--red">
                <div class="stats-kpi-value">${kpiOverdue}</div>
                <div class="stats-kpi-label">Vencidas</div>
            </div>
            <div class="stats-kpi-card stats-kpi--rate">
                <div class="stats-kpi-value">${completionRate}<span class="stats-kpi-pct">%</span></div>
                <div class="stats-kpi-label">Tasa de completación</div>
                <div class="stats-kpi-bar-track"><div class="stats-kpi-bar-fill" style="width:${completionRate}%"></div></div>
            </div>
        </div>

        <div class="stats-charts-row stats-charts-row--2">
            <div class="stats-chart-card">
                <h3>Por prioridad</h3>
                <div class="stats-donut-wrap">
                    <div class="stats-donut-canvas-wrap"><canvas id="chart-priority"></canvas></div>
                    <div class="stats-donut-legend" id="legend-priority"></div>
                </div>
            </div>
            <div class="stats-chart-card">
                <h3>Por estado</h3>
                <div class="stats-donut-wrap">
                    <div class="stats-donut-canvas-wrap"><canvas id="chart-progress"></canvas></div>
                    <div class="stats-donut-legend" id="legend-progress"></div>
                </div>
            </div>
        </div>

        <div class="stats-chart-card">
            <h3>Tareas creadas por mes <span class="stats-chart-sub">(últimos 12 meses)</span></h3>
            <div style="position:relative;height:230px"><canvas id="chart-monthly"></canvas></div>
        </div>

        <div class="stats-charts-row stats-charts-row--2">
            <div class="stats-chart-card">
                <h3>Crecimiento acumulado <span class="stats-chart-sub">(histórico)</span></h3>
                <div style="position:relative;height:210px"><canvas id="chart-cumulative"></canvas></div>
            </div>
            <div class="stats-chart-card">
                <h3>Por categoría <span class="stats-chart-sub">(top ${catEntries.length || '—'})</span></h3>
                <div style="position:relative;height:${Math.max(180, catEntries.length * 36 + 20)}px" id="cat-chart-wrap">
                    <canvas id="chart-categories"></canvas>
                </div>
            </div>
        </div>

        <div class="stats-chart-card stats-chart-card--clickable">
            <h3>Tareas por fecha de finalización <span class="stats-chart-sub">(todos los meses)</span></h3>
            <div class="stats-click-hint">👆 Pulsa sobre una columna para ver las estadísticas de ese mes en el bloque inferior</div>
            <div style="position:relative;height:250px"><canvas id="chart-deadline"></canvas></div>
        </div>

        <div class="stats-charts-row stats-charts-row--3">
            <div class="stats-info-card">
                <div class="stats-info-icon">⏰</div>
                <div class="stats-info-value">${soonCount}</div>
                <div class="stats-info-label">Vencen en los próximos 7 días</div>
            </div>
            <div class="stats-info-card">
                <div class="stats-info-icon">🗓️</div>
                <div class="stats-info-value">${noDeadline}</div>
                <div class="stats-info-label">Sin fecha límite asignada</div>
            </div>
            <div class="stats-info-card">
                <div class="stats-info-icon">📅</div>
                <div class="stats-info-value">${withDeadline}</div>
                <div class="stats-info-label">Con fecha límite asignada</div>
            </div>
        </div>
    </div>

    <!-- ══ BLOQUE 2: ESTADÍSTICAS POR MES ══ -->
    <div class="stats-section-block" id="stats-monthly-block">
        <div class="stats-header">
            <div>
                <div class="stats-section-eyebrow">Desglose mensual</div>
                <h2>Estadísticas por mes <span id="stats-month-badge" class="stats-month-badge hidden"></span></h2>
            </div>
        </div>
        <div id="stats-monthly-content">
            <div class="stats-month-placeholder">
                <div class="stats-month-placeholder-icon">📊</div>
                <p>Selecciona un mes haciendo clic en una columna de la gráfica<br><strong>"Tareas por fecha de finalización"</strong></p>
            </div>
        </div>
    </div>`;

    // ── Donut prioridad ──
    statsCharts.priority = new Chart(document.getElementById('chart-priority'), {
        type: 'doughnut',
        data: { labels: ['Urgente', 'Importante', 'Realizable', 'Opcional'], datasets: [{ data: [byPriority.URGENTE, byPriority.IMPORTANTE, byPriority.REALIZABLE, byPriority.OPCIONAL], backgroundColor: priorityColors, borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }] },
        options: { cutout: '70%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } } }, animation: { duration: 700, easing: 'easeInOutQuart' } }
    });
    document.getElementById('legend-priority').innerHTML =
        ['Urgente', 'Importante', 'Realizable', 'Opcional']
        .map((l, i) => `<div class="stats-legend-item"><span class="stats-legend-dot" style="background:${priorityColors[i]}"></span><span>${l}</span><strong>${[byPriority.URGENTE, byPriority.IMPORTANTE, byPriority.REALIZABLE, byPriority.OPCIONAL][i]}</strong></div>`)
        .join('');

    // ── Donut progreso ──
    statsCharts.progress = new Chart(document.getElementById('chart-progress'), {
        type: 'doughnut',
        data: { labels: ['Pendiente', 'En progreso', 'Parcial', 'Completada'], datasets: [{ data: [byProgress.PENDIENTE, byProgress.EN_PROGRESO, byProgress.PARCIALMENTE_COMPLETADA, byProgress.COMPLETADA], backgroundColor: progressColors, borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }] },
        options: { cutout: '70%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } } }, animation: { duration: 700, easing: 'easeInOutQuart' } }
    });
    document.getElementById('legend-progress').innerHTML =
        ['Pendiente', 'En progreso', 'Parcial', 'Completada']
        .map((l, i) => `<div class="stats-legend-item"><span class="stats-legend-dot" style="background:${progressColors[i]}"></span><span>${l}</span><strong>${[byProgress.PENDIENTE, byProgress.EN_PROGRESO, byProgress.PARCIALMENTE_COMPLETADA, byProgress.COMPLETADA][i]}</strong></div>`)
        .join('');

    // ── Barras: creadas por mes ──
    statsCharts.monthly = new Chart(document.getElementById('chart-monthly'), {
        type: 'bar',
        data: { labels: months12Labels, datasets: [{ label: 'Creadas', data: months12Data, backgroundColor: barColors12, borderRadius: 6, borderSkipped: false }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tarea${ctx.raw !== 1 ? 's' : ''}` } } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#6b7689', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } }, x: { ticks: { color: '#6b7689', font: { size: 11 } }, grid: { display: false } } }, animation: { duration: 600 } }
    });

    // ── Línea: acumulado ──
    statsCharts.cumulative = new Chart(document.getElementById('chart-cumulative'), {
        type: 'line',
        data: { labels: months12Labels, datasets: [{ label: 'Total', data: months12Cumulative, borderColor: '#16314c', backgroundColor: 'rgba(22,49,76,.07)', fill: true, tension: 0.35, pointBackgroundColor: '#e87144', pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tareas` } } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#6b7689', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } }, x: { ticks: { color: '#6b7689', font: { size: 11 } }, grid: { display: false } } }, animation: { duration: 600 } }
    });

    // ── Barras horizontales: categorías ──
    if (catEntries.length > 0) {
        statsCharts.categories = new Chart(document.getElementById('chart-categories'), {
            type: 'bar',
            data: { labels: catEntries.map(([k]) => k), datasets: [{ label: 'Tareas', data: catEntries.map(([, v]) => v), backgroundColor: 'rgba(232,113,68,.78)', borderRadius: 5, borderSkipped: false }] },
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tarea${ctx.raw !== 1 ? 's' : ''}` } } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1, color: '#6b7689', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } }, y: { ticks: { color: '#1a2436', font: { size: 12, weight: '600' } }, grid: { display: false } } }, animation: { duration: 600 } }
        });
    } else {
        document.getElementById('cat-chart-wrap').innerHTML =
            '<div class="empty-state" style="padding:1.5rem;border:none"><div class="es-icon" style="font-size:1.8rem">📁</div><p>Ninguna tarea tiene categoría asignada</p></div>';
    }

    // ── Barras: tareas por fecha de finalización (clickable) ──
    statsCharts.deadline = new Chart(document.getElementById('chart-deadline'), {
        type: 'bar',
        data: { labels: deadlineLabels, datasets: [{ label: 'Tareas', data: deadlineCounts, backgroundColor: deadlineBarColors(), borderRadius: 6, borderSkipped: false }] },
        options: {
            responsive: true, maintainAspectRatio: false,
            onClick: (evt, elements) => {
                if (!elements.length) return;
                selectStatsMonth(statsDeadlineKeys[elements[0].index]);
            },
            onHover: (evt, elements) => {
                evt.native.target.style.cursor = elements.length ? 'pointer' : 'default';
            },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tarea${ctx.raw !== 1 ? 's' : ''}` } } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#6b7689', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } }, x: { ticks: { color: '#6b7689', font: { size: 11 } }, grid: { display: false } } },
            animation: { duration: 600 }
        }
    });
}

function selectStatsMonth(key) {
    statsSelectedMonth = key;

    // Resaltar la barra seleccionada
    if (statsCharts.deadline) {
        statsCharts.deadline.data.datasets[0].backgroundColor = statsDeadlineKeys.map(k =>
            k === key    ? 'rgba(232,113,68,.92)' :
            k === 'NONE' ? 'rgba(22,49,76,.38)'   :
                           'rgba(78,181,205,.65)'
        );
        statsCharts.deadline.update('none');
    }

    // Badge con el mes seleccionado
    const badge = document.getElementById('stats-month-badge');
    if (badge) {
        if (key === 'NONE') {
            badge.textContent = 'Sin fecha de finalización';
        } else {
            const [y, m] = key.split('-');
            badge.textContent = CAL_MONTHS[parseInt(m) - 1] + ' ' + y;
        }
        badge.classList.remove('hidden');
    }

    // Filtrar tareas del mes seleccionado
    const monthTasks = key === 'NONE'
        ? statsAllTasks.filter(t => !t.deadline)
        : statsAllTasks.filter(t => {
            if (!t.deadline) return false;
            const d   = new Date(t.deadline);
            const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            return mKey === key;
        });

    renderMonthlyStats(monthTasks, key);
    document.getElementById('stats-monthly-block').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderMonthlyStats(tasks, monthKey) {
    Object.values(statsMonthlyCharts).forEach(c => c.destroy());
    statsMonthlyCharts = {};

    const now = new Date();
    const byProgress = { PENDIENTE: 0, EN_PROGRESO: 0, PARCIALMENTE_COMPLETADA: 0, COMPLETADA: 0 };
    const byPriority = { URGENTE: 0, IMPORTANTE: 0, REALIZABLE: 0, OPCIONAL: 0 };
    let overdue = 0;

    for (const t of tasks) {
        byProgress[t.progress] = (byProgress[t.progress] || 0) + 1;
        byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
        if (t.deadline && new Date(t.deadline) < now && t.progress !== 'COMPLETADA') overdue++;
    }

    const total          = tasks.length;
    const completionRate = total > 0 ? Math.round(byProgress.COMPLETADA / total * 100) : 0;

    const catCount = {};
    for (const t of tasks) {
        for (const c of (t.categories || [])) catCount[c.title] = (catCount[c.title] || 0) + 1;
    }
    const catEntries = Object.entries(catCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

    const priorityColors = ['#e04848', '#e87144', '#4eb5cd', '#9ca3af'];
    const progressColors = ['#d1d5db', '#e87144', '#4eb5cd', '#22c55e'];

    const monthLabel = monthKey === 'NONE'
        ? 'tareas sin fecha de finalización'
        : (() => { const [y, m] = monthKey.split('-'); return CAL_MONTHS[parseInt(m) - 1] + ' ' + y; })();

    if (total === 0) {
        document.getElementById('stats-monthly-content').innerHTML = `
            <div class="empty-state" style="padding:2.5rem 1rem;background:#fff;border-style:solid">
                <div class="es-icon">📭</div>
                <h3>Sin tareas</h3>
                <p>No hay tareas para ${monthLabel}.</p>
            </div>`;
        return;
    }

    // La tarjeta 5 es "Vencidas" para meses con fecha, o "Parciales" para sin-fecha
    const card5 = monthKey !== 'NONE'
        ? `<div class="stats-kpi-card stats-kpi--red"><div class="stats-kpi-value">${overdue}</div><div class="stats-kpi-label">Vencidas</div></div>`
        : `<div class="stats-kpi-card stats-kpi--muted"><div class="stats-kpi-value">${byProgress.PARCIALMENTE_COMPLETADA}</div><div class="stats-kpi-label">Parciales</div></div>`;

    document.getElementById('stats-monthly-content').innerHTML = `
        <div class="stats-monthly-label">Mostrando datos para <strong>${monthLabel}</strong> &middot; ${total} tarea${total !== 1 ? 's' : ''}</div>

        <div class="stats-kpi-row">
            <div class="stats-kpi-card stats-kpi--navy">
                <div class="stats-kpi-value">${total}</div>
                <div class="stats-kpi-label">Tareas del mes</div>
            </div>
            <div class="stats-kpi-card stats-kpi--green">
                <div class="stats-kpi-value">${byProgress.COMPLETADA}</div>
                <div class="stats-kpi-label">Completadas</div>
            </div>
            <div class="stats-kpi-card stats-kpi--orange">
                <div class="stats-kpi-value">${byProgress.EN_PROGRESO}</div>
                <div class="stats-kpi-label">En progreso</div>
            </div>
            <div class="stats-kpi-card stats-kpi--muted">
                <div class="stats-kpi-value">${byProgress.PENDIENTE}</div>
                <div class="stats-kpi-label">Pendientes</div>
            </div>
            ${card5}
            <div class="stats-kpi-card stats-kpi--rate">
                <div class="stats-kpi-value">${completionRate}<span class="stats-kpi-pct">%</span></div>
                <div class="stats-kpi-label">Tasa de completación</div>
                <div class="stats-kpi-bar-track"><div class="stats-kpi-bar-fill" style="width:${completionRate}%"></div></div>
            </div>
        </div>

        <div class="stats-charts-row stats-charts-row--2">
            <div class="stats-chart-card">
                <h3>Por prioridad</h3>
                <div class="stats-donut-wrap">
                    <div class="stats-donut-canvas-wrap"><canvas id="chart-m-priority"></canvas></div>
                    <div class="stats-donut-legend" id="legend-m-priority"></div>
                </div>
            </div>
            <div class="stats-chart-card">
                <h3>Por estado</h3>
                <div class="stats-donut-wrap">
                    <div class="stats-donut-canvas-wrap"><canvas id="chart-m-progress"></canvas></div>
                    <div class="stats-donut-legend" id="legend-m-progress"></div>
                </div>
            </div>
        </div>

        ${catEntries.length > 0 ? `
        <div class="stats-chart-card">
            <h3>Por categoría <span class="stats-chart-sub">(este mes)</span></h3>
            <div style="position:relative;height:${Math.max(160, catEntries.length * 36 + 20)}px">
                <canvas id="chart-m-categories"></canvas>
            </div>
        </div>` : ''}`;

    statsMonthlyCharts.priority = new Chart(document.getElementById('chart-m-priority'), {
        type: 'doughnut',
        data: { labels: ['Urgente', 'Importante', 'Realizable', 'Opcional'], datasets: [{ data: [byPriority.URGENTE, byPriority.IMPORTANTE, byPriority.REALIZABLE, byPriority.OPCIONAL], backgroundColor: priorityColors, borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }] },
        options: { cutout: '70%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } } }, animation: { duration: 700, easing: 'easeInOutQuart' } }
    });
    document.getElementById('legend-m-priority').innerHTML =
        ['Urgente', 'Importante', 'Realizable', 'Opcional']
        .map((l, i) => `<div class="stats-legend-item"><span class="stats-legend-dot" style="background:${priorityColors[i]}"></span><span>${l}</span><strong>${[byPriority.URGENTE, byPriority.IMPORTANTE, byPriority.REALIZABLE, byPriority.OPCIONAL][i]}</strong></div>`)
        .join('');

    statsMonthlyCharts.progress = new Chart(document.getElementById('chart-m-progress'), {
        type: 'doughnut',
        data: { labels: ['Pendiente', 'En progreso', 'Parcial', 'Completada'], datasets: [{ data: [byProgress.PENDIENTE, byProgress.EN_PROGRESO, byProgress.PARCIALMENTE_COMPLETADA, byProgress.COMPLETADA], backgroundColor: progressColors, borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }] },
        options: { cutout: '70%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } } }, animation: { duration: 700, easing: 'easeInOutQuart' } }
    });
    document.getElementById('legend-m-progress').innerHTML =
        ['Pendiente', 'En progreso', 'Parcial', 'Completada']
        .map((l, i) => `<div class="stats-legend-item"><span class="stats-legend-dot" style="background:${progressColors[i]}"></span><span>${l}</span><strong>${[byProgress.PENDIENTE, byProgress.EN_PROGRESO, byProgress.PARCIALMENTE_COMPLETADA, byProgress.COMPLETADA][i]}</strong></div>`)
        .join('');

    if (catEntries.length > 0) {
        statsMonthlyCharts.categories = new Chart(document.getElementById('chart-m-categories'), {
            type: 'bar',
            data: { labels: catEntries.map(([k]) => k), datasets: [{ label: 'Tareas', data: catEntries.map(([, v]) => v), backgroundColor: 'rgba(22,49,76,.65)', borderRadius: 5, borderSkipped: false }] },
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tarea${ctx.raw !== 1 ? 's' : ''}` } } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1, color: '#6b7689', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } }, y: { ticks: { color: '#1a2436', font: { size: 12, weight: '600' } }, grid: { display: false } } }, animation: { duration: 600 } }
        });
    }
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
        closeModal();
        closeTagModal();
        closeCategoryModal();
        closeConfirm();
        closeProfileModal();
    }
});
