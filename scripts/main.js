// ===================== MAIN NAVIGATION LOGIC =====================

// Función para manejar la navegación entre páginas
function handleNavigation() {
  // Esta función se ejecuta en la página de inicio
  // Las páginas individuales manejan su propia lógica
  console.log('Sistema de Gestión de Tickets - Página de inicio');
}

// Función para verificar autenticación
function checkAuth() {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const currentPage = window.location.pathname;
  
  // Si está en login.html y ya está autenticado, redirigir a tickets
  if (currentPage.includes('login.html') && isAuthenticated) {
    window.location.href = 'pages/tickets.html';
  }
  
  // Si está en tickets.html y no está autenticado, redirigir a login
  if (currentPage.includes('tickets.html') && !isAuthenticated) {
    window.location.href = 'pages/login.html';
  }
}

// Función para manejar logout
function handleLogout() {
  localStorage.removeItem('isAuthenticated');
  localStorage.removeItem('savedEmail');
  localStorage.removeItem('rememberMe');
  window.location.href = 'pages/login.html';
}

// Función para simular autenticación exitosa
function simulateLogin() {
  localStorage.setItem('isAuthenticated', 'true');
  window.location.href = 'pages/tickets.html';
}

// Event listeners globales
document.addEventListener('DOMContentLoaded', () => {
  // Verificar autenticación
  checkAuth();

  // Manejar logout desde cualquier página
  const logoutButtons = document.querySelectorAll('[data-logout]');
  logoutButtons.forEach(btn => {
    btn.addEventListener('click', handleLogout);
  });
  
  // Manejar demo button
  const demoButton = document.querySelector('[data-demo]');
  if (demoButton) {
    demoButton.addEventListener('click', (e) => {
      e.preventDefault();
      simulateLogin();
    });
  }
});

// Función para manejar errores de navegación
window.addEventListener('error', (e) => {
  console.error('Error en la aplicación:', e.error);
});

// Función para manejar cambios de visibilidad de la página
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    console.log('Página oculta');
  } else {
    console.log('Página visible');
  }
});
