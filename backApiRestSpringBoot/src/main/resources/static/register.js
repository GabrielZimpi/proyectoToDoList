const EYE_SVG     = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.innerHTML = showing ? EYE_SVG : EYE_OFF_SVG;
    btn.setAttribute('aria-label', showing ? 'Mostrar contraseña' : 'Ocultar contraseña');
}

// Redirigir a la app si ya hay sesión válida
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

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('reg-password2').addEventListener('input', checkPasswordMatch);
    document.getElementById('reg-password').addEventListener('input', () => {
        if (document.getElementById('reg-password2').value) checkPasswordMatch();
    });
});

function checkPasswordMatch() {
    const p1 = document.getElementById('reg-password').value;
    const p2 = document.getElementById('reg-password2').value;
    const msg = document.getElementById('pwd-mismatch');
    if (p2 && p1 !== p2) {
        msg.classList.remove('hidden');
    } else {
        msg.classList.add('hidden');
    }
}

async function doRegister() {
    const username  = document.getElementById('reg-username').value.trim();
    const email     = document.getElementById('reg-email').value.trim();
    const password  = document.getElementById('reg-password').value;
    const password2 = document.getElementById('reg-password2').value;

    hideError(); hideSuccess();
    if (!username || !email || !password || !password2) { showError('Completa todos los campos.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))  { showError('Introduce un email válido (por ejemplo: usuario@dominio.com).'); return; }
    if (password.length < 6)                             { showError('La contraseña debe tener al menos 6 caracteres.'); return; }
    if (password !== password2) {
        document.getElementById('pwd-mismatch').classList.remove('hidden');
        return;
    }

    const btn = document.getElementById('btn-register');
    btn.disabled    = true;
    btn.textContent = 'Creando cuenta...';

    try {
        const res = await fetch('/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        if (res.status === 409) {
            const err = await res.json().catch(() => ({}));
            const detail = err.detail || '';
            if (detail.toLowerCase().includes('email')) {
                showError('El email introducido ya está en uso. Prueba con otro.');
            } else {
                showError('El nombre de usuario ya está en uso. Elige otro.');
            }
            return;
        }
        if (!res.ok) {
            showError('No se pudo crear la cuenta. Inténtalo de nuevo.');
            return;
        }

        showSuccess('¡Cuenta creada! Revisa tu email y pulsa el enlace de activación para poder iniciar sesión.');
        btn.textContent = '✓ Cuenta creada';
        setTimeout(() => {
            window.location.replace('/index.html');
        }, 5000);

    } catch (_) {
        showError('No se pudo conectar con el servidor.');
    } finally {
        if (btn.textContent !== '✓ Cuenta creada') {
            btn.disabled    = false;
            btn.textContent = 'Crear cuenta';
        }
    }
}

function showError(msg)   { const el = document.getElementById('reg-error');   el.textContent = msg; el.classList.remove('hidden'); }
function hideError()      { document.getElementById('reg-error').classList.add('hidden'); }
function showSuccess(msg) { const el = document.getElementById('reg-success'); el.textContent = msg; el.classList.remove('hidden'); }
function hideSuccess()    { document.getElementById('reg-success').classList.add('hidden'); }
