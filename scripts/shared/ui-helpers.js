// ===================== FUNCIONES DE UI COMPARTIDAS =====================

// Inicializar menú móvil
function initMobileMenu() {
  const btnMenu = document.getElementById('btnMenu');
  const sidebar = document.querySelector('#view-tickets .sidebar');
  const topbar = document.querySelector('#view-tickets .topbar');
  const content = document.querySelector('#view-tickets .content');
  
  if (btnMenu && sidebar) {
    btnMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      
      if (window.innerWidth > 1024) {
        // Desktop: colapsar/expandir sidebar
        sidebar.classList.toggle('collapsed');
        if (topbar) topbar.classList.toggle('sidebar-collapsed');
        if (content) content.classList.toggle('sidebar-collapsed');
      } else {
        // Móvil: mostrar/ocultar sidebar
        sidebar.classList.toggle('mobile-visible');
      }
    });
    
    // Cerrar menú móvil al hacer clic fuera
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 1024 && 
          sidebar.classList.contains('mobile-visible') &&
          !sidebar.contains(e.target) && 
          !btnMenu.contains(e.target)) {
        sidebar.classList.remove('mobile-visible');
      }
    });
    
    // Limpiar clases al cambiar tamaño de ventana
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) {
        sidebar.classList.remove('mobile-visible');
      } else {
        sidebar.classList.remove('collapsed');
        if (topbar) topbar.classList.remove('sidebar-collapsed');
        if (content) content.classList.remove('sidebar-collapsed');
      }
    });
  }
}

// Obtener etiqueta de estado
function getStatusLabel(status) {
  const labels = {
    'por-cerrar': 'Por cerrar',
    'rechazados': 'Rechazado',
    'cerrados': 'Cerrado',
    'eliminados': 'Eliminado'
  };
  return labels[status] || status;
}

// Actualizar contadores de chips
function updateChipCounts(tickets) {
  const counts = tickets.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {
    'por-cerrar': 0,
    'rechazados': 0,
    'cerrados': 0,
    'eliminados': 0
  });
  
  document.querySelectorAll('#view-tickets .chips .chip').forEach(chip => {
    const st = chip.dataset.status;
    const badge = chip.querySelector('.badge');
    if (badge) badge.textContent = counts[st] || 0;
  });
}

// Activar chip seleccionado
function activateChip(status) {
  document.querySelectorAll('#view-tickets .chips .chip')
    .forEach(c => c.classList.toggle('chip-active', c.dataset.status === status));
}

// Inicializar editor Quill
function initQuillEditor(containerId, placeholder = 'Escribe la descripción...') {
  if (typeof Quill === 'undefined') {
    console.error('Quill no está cargado');
    return null;
  }

  return new Quill(containerId, {
    theme: 'snow',
    placeholder: placeholder,
    modules: {
      toolbar: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        ['blockquote', 'code-block'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        ['link', 'image'],
        ['clean']
      ]
    }
  });
}

// Configurar evento de cambio de archivo
function setupFileInput(inputId, labelId) {
  const input = document.getElementById(inputId);
  const label = document.getElementById(labelId);
  
  if (input && label) {
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      label.textContent = file ? file.name : 'Selecciona documento';
    });
  }
}

// Función para detectar móvil
function isMobile() {
  return window.matchMedia('(max-width: 700px)').matches;
}

// Configurar navegación del sidebar
function setupSidebarNavigation() {
  const navTickets = document.querySelector('#view-tickets [data-nav="tickets"]');
  const navMonitor = document.querySelector('#view-tickets [data-nav="monitor"]');
  
  if (navTickets) {
    navTickets.addEventListener('click', (e) => {
      const href = navTickets.getAttribute('href') || '';
      if (href.trim() === '#' || href.trim() === '') {
        e.preventDefault();
      }
    });
  }
  
  if (navMonitor) {
    navMonitor.addEventListener('click', (e) => {
      const href = navMonitor.getAttribute('href') || '';
      if (href.trim() === '#' || href.trim() === '') {
        e.preventDefault();
      }
    });
  }
}

// Configurar logout
function setupLogout(redirectUrl = './login.html') {
  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
        localStorage.removeItem('isAuthenticated');
        localStorage.removeItem('savedEmail');
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('userSession');
        window.location.href = redirectUrl;
      }
    });
  }
}

// Manejar impresión de modal
function setupModalPrint(buttonId, modalId) {
  const button = document.getElementById(buttonId);
  if (button) {
    button.addEventListener('click', () => {
      const actions = document.querySelectorAll(`#${modalId} .dialog-actions`);
      actions.forEach(action => action.style.display = 'none');
      
      window.print();
      
      setTimeout(() => {
        actions.forEach(action => action.style.display = 'flex');
      }, 100);
    });
  }
}

// Renderizar tarjetas para móvil
function renderTicketsCards(tickets, containerId = 'tickets-cards') {
  const cardsContainer = document.getElementById(containerId);
  if (!cardsContainer) return;

  cardsContainer.innerHTML = tickets.map(t => `
    <div class="tickets-card" style="border:1px solid #eee; border-radius:8px; margin-bottom:16px; padding:16px; background:#fff; box-shadow:0 1px 4px rgba(0,0,0,0.04);">
      <div style="font-weight:600; color:#1B368C; margin-bottom:8px;">${t.asunto || '—'}</div>
      <div style="margin-bottom:8px;"><strong>Estado:</strong> <span style="color:#7D8BB7;">${getStatusLabel(t.status)}</span></div>
      <div style="margin-bottom:8px;"><strong>Usuario:</strong> ${t.usuario || '—'}</div>
      <div style="margin-bottom:8px;"><strong>Fecha inicio:</strong> ${t.fi || '—'}</div>
      <div style="margin-bottom:8px;"><strong>Fecha cierre:</strong> ${t.fc || '—'}</div>
      <div style="display:flex; gap:8px; margin-top:12px;">
        <button class="icon-btn btn-view" title="Ver" data-id="${t.id}">
          <span class="material-icons">visibility</span>
        </button>
        <button class="icon-btn btn-historial" title="Historial" data-id="${t.id}">
          <span class="material-icons">history</span>
        </button>
        <button class="icon-btn btn-edit" title="Editar" data-id="${t.id}">
          <span class="material-icons">edit</span>
        </button>
      </div>
    </div>
  `).join('');
}

// Alternar entre tabla y tarjetas
function toggleTableCards(tableId, cardsId, renderCallback) {
  const table = document.getElementById(tableId);
  const cards = document.getElementById(cardsId);
  
  if (isMobile()) {
    if (table) table.style.display = 'none';
    if (cards) {
      cards.style.display = '';
      if (renderCallback) renderCallback();
    }
  } else {
    if (table) table.style.display = '';
    if (cards) cards.style.display = 'none';
  }
}

// Configurar búsqueda en tiempo real
function setupSearch(inputId, callback) {
  const input = document.getElementById(inputId);
  if (input) {
    input.addEventListener('input', (e) => {
      const term = (e.target.value || '').toLowerCase().trim();
      callback(term);
    });
  }
}

// Configurar chips de filtro
function setupFilterChips(callback) {
  document.querySelectorAll('#view-tickets .chips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const status = chip.dataset.status;
      activateChip(status);
      callback(status);
    });
  });
}

