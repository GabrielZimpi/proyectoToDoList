// Mostrar mensajes según parámetros de URL (activación, confirmación de email, etc.)
(function checkUrlParams() {
    const p = new URLSearchParams(window.location.search);
    if (p.get('activated') === '1') {
        showInfo('¡Cuenta activada! Ya puedes iniciar sesión.');
    } else if (p.get('email-confirmed') === '1') {
        showInfo('¡Email actualizado correctamente!');
    } else if (p.get('error') === 'activation') {
        showError('El enlace de activación no es válido o ha expirado.');
    } else if (p.get('error') === 'email-confirm') {
        showError('El enlace de confirmación no es válido o ha expirado.');
    }
    // Limpiar params de la URL sin recargar
    if (p.toString()) window.history.replaceState({}, '', '/index.html');
})();

// Redirigir si ya hay sesión válida
(async function () {
    const auth = sessionStorage.getItem('auth');
    const user = sessionStorage.getItem('user');
    if (!auth || !user) return;
    try {
        const res = await fetch('/auth/me', { headers: { 'Authorization': auth } });
        if (res.status === 401) { sessionStorage.clear(); return; }
        const info = await res.json();
        window.location.replace(info.role === 'ADMIN' ? '/admin.html' : '/app.html');
    } catch (_) { sessionStorage.clear(); }
})();

async function doLogin() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) { showError('Introduce usuario y contraseña.'); return; }

    const btn = document.getElementById('btn-login');
    btn.disabled    = true;
    btn.textContent = 'Entrando...';
    hideError(); hideInfo();

    const auth = 'Basic ' + btoa(unescape(encodeURIComponent(username + ':' + password)));
    try {
        const res = await fetch('/auth/me', { headers: { 'Authorization': auth } });
        if (res.status === 401) {
            try {
                const err = await res.json();
                if (err.detail && err.detail.includes('activa')) {
                    showError('Tu cuenta no está activa. Revisa tu email para confirmar el registro.');
                } else {
                    showError('Usuario o contraseña incorrectos.');
                }
            } catch (_) {
                showError('Usuario o contraseña incorrectos.');
            }
            return;
        }
        const info = await res.json();
        sessionStorage.setItem('auth',     auth);
        sessionStorage.setItem('user',     username);
        sessionStorage.setItem('role',     info.role);
        sessionStorage.setItem('fullname', info.fullname || '');
        sessionStorage.setItem('email',    info.email    || '');
        window.location.replace(info.role === 'ADMIN' ? '/admin.html' : '/app.html');
    } catch (_) {
        showError('No se pudo conectar con el servidor.');
    } finally {
        btn.disabled    = false;
        btn.textContent = 'Entrar';
    }
}

// ── Recuperar contraseña ─────────────────────────────────

function openForgotModal() {
    document.getElementById('forgot-email').value = '';
    clearForgotMsg();
    document.getElementById('forgot-form').classList.remove('hidden');
    document.getElementById('forgot-overlay').classList.remove('hidden');
    document.getElementById('forgot-email').focus();
}

function closeForgotModal() {
    document.getElementById('forgot-overlay').classList.add('hidden');
}

async function doForgotPassword() {
    const email = document.getElementById('forgot-email').value.trim();
    clearForgotMsg();

    if (!email) {
        showForgotError('Introduce tu email.');
        return;
    }

    const btn = document.getElementById('btn-forgot');
    btn.disabled    = true;
    btn.textContent = 'Enviando...';

    try {
        const res = await fetch('/auth/request-password-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        if (res.ok) {
            document.getElementById('forgot-form').classList.add('hidden');
            showForgotSuccess('Enlace enviado. Revisa tu bandeja de entrada (y la carpeta de spam).');
        } else {
            const err = await res.json().catch(() => ({}));
            showForgotError(err.detail || 'No existe ninguna cuenta con esos datos.');
        }
    } catch (_) {
        showForgotError('No se pudo conectar con el servidor.');
    } finally {
        btn.disabled    = false;
        btn.textContent = 'Enviar enlace';
    }
}

// ── Helpers ──────────────────────────────────────────────

function showError(msg)       { const el = document.getElementById('login-error');   el.textContent = msg; el.classList.remove('hidden'); }
function hideError()          { document.getElementById('login-error').classList.add('hidden'); }
function showInfo(msg)        { const el = document.getElementById('login-info');    el.textContent = msg; el.classList.remove('hidden'); }
function hideInfo()           { document.getElementById('login-info').classList.add('hidden'); }
function showForgotError(msg) { const el = document.getElementById('forgot-error');   el.textContent = msg; el.classList.remove('hidden'); }
function showForgotSuccess(msg){ const el = document.getElementById('forgot-success'); el.textContent = msg; el.classList.remove('hidden'); }
function clearForgotMsg()     { document.getElementById('forgot-error').classList.add('hidden'); document.getElementById('forgot-success').classList.add('hidden'); }

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('username').addEventListener('keydown', e => {
        if (e.key === 'Enter') document.getElementById('password').focus();
    });
    document.getElementById('password').addEventListener('keydown', e => {
        if (e.key === 'Enter') doLogin();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeForgotModal();
    });
});
