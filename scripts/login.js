// ===================== LOGIN LOGIC - SIMPLIFICADO =====================

const form = document.getElementById('loginForm');
const emailEl = document.getElementById('email');
const passEl = document.getElementById('password');
const togglePasswordBtn = document.getElementById('togglePassword');

// Función para validar email
function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

// Función para mostrar/ocultar contraseña
function togglePasswordVisibility() {
  const passwordInput = document.getElementById('password');
  const icon = togglePasswordBtn?.querySelector('.material-icons');

  if (!passwordInput || !icon) return;

  if (passwordInput.type === 'password') {
    passwordInput.type = 'text';
    icon.textContent = 'visibility_off';
  } else {
    passwordInput.type = 'password';
    icon.textContent = 'visibility';
  }
}

// Función para redirigir al dashboard
function redirectToTickets() {
  // Guardar estado de autenticación
  localStorage.setItem('isAuthenticated', 'true');
  window.location.href = 'dashboard.html';
}

// Event listener del formulario
form?.addEventListener('submit', (e) => {
  e.preventDefault();

  // Verificar que los elementos existen
  if (!emailEl || !passEl) return;

  const email = emailEl.value.trim();
  const pass = passEl.value.trim();

  // Validación simple con alerts
  if (!email) {
    alert('Por favor, ingresa tu correo.');
    emailEl.focus();
    return;
  }

  if (!validateEmail(email)) {
    alert('El correo no tiene un formato válido.');
    emailEl.focus();
    return;
  }

  if (!pass) {
    alert('Por favor, ingresa tu contraseña.');
    passEl.focus();
    return;
  }

  if (pass.length < 6) {
    alert('La contraseña debe tener al menos 6 caracteres.');
    passEl.focus();
    return;
  }

  // Si todo es válido, simular autenticación exitosa
  console.log('Login exitoso:', { email, pass });
  
  // Mostrar loading en el botón
  const submitBtn = document.getElementById('btnIngresar');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = 'Ingresando...';
  submitBtn.disabled = true;
  
  // Simular delay de autenticación
  setTimeout(() => {
    redirectToTickets();
  }, 1500);
});

// Toggle password visibility
togglePasswordBtn?.addEventListener('click', togglePasswordVisibility);

// Botón crear cuenta
document.getElementById('btnCrear')?.addEventListener('click', () => {
  alert('Funcionalidad de crear cuenta no implementada aún');
});

// Enlace olvidé mi contraseña
document.querySelector('.help')?.addEventListener('click', (e) => {
  e.preventDefault();
  alert('Funcionalidad de recuperar contraseña no implementada aún');
});

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  // Verificar que los elementos existen
  if (!emailEl || !passEl || !form) {
    console.error('No se encontraron los elementos necesarios del formulario');
    return;
  }

  // Focus en el primer campo
  emailEl.focus();

  // Verificar si hay datos guardados
  const savedEmail = localStorage.getItem('savedEmail');
  const rememberMe = localStorage.getItem('rememberMe') === 'true';

  if (rememberMe && savedEmail && emailEl) {
    emailEl.value = savedEmail;
    const rememberCheckbox = document.getElementById('remember');
    if (rememberCheckbox) {
      rememberCheckbox.checked = true;
    }
  }
});

// Guardar email si está marcado "recordar"
document.getElementById('remember')?.addEventListener('change', (e) => {
  if (e.target.checked && emailEl.value) {
    localStorage.setItem('savedEmail', emailEl.value);
    localStorage.setItem('rememberMe', 'true');
  } else {
    localStorage.removeItem('savedEmail');
    localStorage.removeItem('rememberMe');
  }
});
