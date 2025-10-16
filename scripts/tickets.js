// ===================== TICKETS LOGIC =====================

// Servicios (expuestos globalmente para el sistema de notificaciones)
const ticketService = new TicketService();
const modalManager = new TicketModalManager(ticketService);
window.ticketService = ticketService;
window.modalManager = modalManager;

// Estado global
let editingTicketId = null;
let currentStatus = 'cerrados';
let currentTerm = '';
let quill;
let changeQuill;

// Referencias DOM
const rowsEl = document.getElementById('rows');
const q = document.getElementById('q');
const theadEl = document.getElementById('thead');
const tableEl = document.getElementById('table');
const panelTitleEl = document.querySelector('#view-tickets .panel-head h1');
const newTicketModal = document.getElementById('newTicketModal');
const btnNuevoTicket = document.getElementById('btnNuevoTicket');
const newTicketForm = document.getElementById('newTicketForm');
const fileInput = document.getElementById('new-documento');
const fileName = document.getElementById('file-name');
const changeStateModal = document.getElementById('changeStateModal');
const changeStateForm = document.getElementById('changeStateForm');
const changeFileInput = document.getElementById('change-documento');
const changeFileName = document.getElementById('change-file-name');
let ticketToChange = null;

// Headers de tabla
const HEAD_DEFAULT = ['Estado', 'Asunto', 'Usuario', 'Fecha de inicio', 'Fecha de cierre', 'Acciones'];

// ===================== FUNCIONES DE TABLA =====================

function setHead(labels) {
  if (!theadEl) return;
  theadEl.innerHTML = `
    <div>${labels[0]}</div>
    <div>${labels[1]}</div>
    <div>${labels[2]}</div>
    <div>${labels[3]}</div>
    <div>${labels[4]}</div>
    <div class="th-actions">${labels[5]}</div>
  `;
}

function rowTemplate(t) {
  return `
    <article class="row" data-status="${t.status}">
      <div class="state">
        <span class="state-badge">${t.getStatusLabel()}</span>
      </div>
      <div class="asunto">${t.asunto || '—'}</div>
      <div class="usuario">${t.usuario || '—'}</div>
      <div class="fi">${t.fi || '—'}</div>
      <div class="fc">${t.fc || '—'}</div>
      <div class="actions">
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
    </article>`;
}

function renderTickets() {
  if (!rowsEl) return;

  // Obtener tickets filtrados usando el servicio
  const tickets = ticketService.filterTickets({
    status: currentStatus,
    searchTerm: currentTerm
  });

  tableEl?.classList.remove('layout-por-cerrar');
  setHead(HEAD_DEFAULT);

  rowsEl.innerHTML = tickets.map(rowTemplate).join('');

  wireRowButtons();
  updateChipCounts(ticketService.getAllTickets());
  toggleTicketsTableCards();
}

function wireRowButtons() {
  rowsEl.querySelectorAll('.btn-view').forEach(b => {
    b.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) modalManager.openTicketDetail(t);
    });
  });
  
  rowsEl.querySelectorAll('.btn-historial').forEach(b => {
    b.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) modalManager.openHistorial(t);
    });
  });
  
  rowsEl.querySelectorAll('.btn-edit').forEach(b => {
    b.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) openChangeStateModal(t);
    });
  });
}

// ===================== MODAL DE TICKET CREADO =====================

function showTicketCreatedModal(ticket) {
  // Crear modal si no existe
  let modal = document.getElementById('ticketCreatedModal');
  
  if (!modal) {
    const modalHTML = `
      <div id="ticketCreatedModal" class="modal hidden" style="display: flex; align-items: center; justify-content: center;">
        <div class="dialog" style="max-width: 450px; text-align: center; padding: 40px 30px;">
          <div style="display: flex; justify-content: center; margin-bottom: 20px;">
            <img src="../assets/images/ticket_azul.png" alt="Ticket creado" style="width: 80px; height: auto;">
          </div>
          <p style="font-size: 16px; color: #000; margin-bottom: 30px;">Se ha creado un ticket nuevo</p>
          <div style="display: flex; justify-content: center;">
            <button id="btnVerDetalleTicketCreado" class="btn btn-primary" style="background: #1B368C; color: white; padding: 12px 40px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 500;">
              Ver detalle
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('ticketCreatedModal');
    
    // Agregar evento al botón Ver detalle
    document.getElementById('btnVerDetalleTicketCreado').addEventListener('click', () => {
      modalManager.close('ticketCreatedModal');
      modalManager.openTicketDetail(ticket);
    });
    
    // Cerrar al hacer click fuera del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modalManager.close('ticketCreatedModal');
      }
    });
  } else {
    // Actualizar el evento del botón con el nuevo ticket
    const btnVerDetalle = document.getElementById('btnVerDetalleTicketCreado');
    const newBtn = btnVerDetalle.cloneNode(true);
    btnVerDetalle.parentNode.replaceChild(newBtn, btnVerDetalle);
    
    newBtn.addEventListener('click', () => {
      modalManager.close('ticketCreatedModal');
      modalManager.openTicketDetail(ticket);
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketCreatedModal');
}

// ===================== MODAL DE TICKET ACTUALIZADO =====================

function showTicketUpdatedModal() {
  // Crear modal si no existe
  let modal = document.getElementById('ticketUpdatedModal');
  
  if (!modal) {
    const modalHTML = `
      <div id="ticketUpdatedModal" class="modal hidden" style="display: flex; align-items: center; justify-content: center;">
        <div class="dialog" style="max-width: 450px; text-align: center; padding: 40px 30px;">
          <div style="display: flex; justify-content: center; margin-bottom: 20px;">
            <img src="../assets/images/ticket_verde.png" alt="Ticket actualizado" style="width: 80px; height: auto;">
          </div>
          <p style="font-size: 16px; color: #000; margin-bottom: 30px;">Se ha registrado la atención del ticket</p>
          <div style="display: flex; justify-content: center;">
            <button id="btnCerrarTicketActualizado" class="btn btn-primary" style="background: #1B368C; color: white; padding: 12px 40px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 500;">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('ticketUpdatedModal');
    
    // Agregar evento al botón Cerrar
    document.getElementById('btnCerrarTicketActualizado').addEventListener('click', () => {
      modalManager.close('ticketUpdatedModal');
    });
    
    // Cerrar al hacer click fuera del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modalManager.close('ticketUpdatedModal');
      }
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketUpdatedModal');
}

// ===================== FUNCIONES DEL MODAL NUEVO TICKET =====================

function openNewTicketModal() {
  editingTicketId = null;
  document.getElementById('new-title').textContent = 'Nuevo ticket';
  modalManager.open('newTicketModal');
  newTicketForm.reset();
  if (quill) quill.setText('');
  fileName.textContent = 'Selecciona documento';
}

function closeNewTicketModal() {
  modalManager.close('newTicketModal');
}

function openEditTicketModal(ticket) {
  editingTicketId = ticket.id;
  document.getElementById('new-title').textContent = 'Editar ticket';
  
  document.getElementById('new-area').value = ticket.area || '';
  document.getElementById('new-servicio').value = ticket.asunto || '';
  document.getElementById('new-tipo-servicio').value = ticket.tipoServicio || '';
  document.getElementById('new-requerimiento').value = ticket.requerimiento || '';
  document.getElementById('new-prioridad').value = ticket.prioridad || '';
  
  if (quill && ticket.descripcion) {
    quill.root.innerHTML = ticket.descripcion;
  }
  
  fileName.textContent = ticket.documento || 'Selecciona documento';
  modalManager.open('newTicketModal');
}

function handleNewTicketSubmit(e) {
  e.preventDefault();
  
  const formData = new FormData(newTicketForm);
  const ticketData = {
    area: formData.get('area').trim(),
    asunto: formData.get('servicio').trim(),
    tipoServicio: formData.get('tipoServicio').trim(),
    requerimiento: formData.get('requerimiento').trim(),
    prioridad: formData.get('prioridad'),
    descripcion: quill ? quill.root.innerHTML : '',
    documento: fileInput.files[0] ? fileInput.files[0].name : null,
    usuario: 'Marlon Mejía'
  };
  
  // Validaciones simples
  if (!ticketData.area) {
    alert('Por favor, ingresa el área.');
    return;
  }
  if (!ticketData.asunto) {
    alert('Por favor, ingresa el servicio.');
    return;
  }
  if (!ticketData.tipoServicio) {
    alert('Por favor, ingresa el tipo de servicio.');
    return;
  }
  if (!ticketData.requerimiento) {
    alert('Por favor, ingresa el requerimiento.');
    return;
  }
  if (!ticketData.prioridad) {
    alert('Por favor, selecciona la prioridad.');
    return;
  }
  
  try {
    if (editingTicketId) {
      // EDITAR ticket
      ticketService.updateTicket(editingTicketId, ticketData);
      ticketService.addHistoryEvent(editingTicketId, 'REVISIÓN', 'Se revisó el ticket.');
      alert('Ticket actualizado exitosamente');
    } else {
      // CREAR ticket
      const newTicket = ticketService.createTicket(ticketData);
      showTicketCreatedModal(newTicket);
    }
    
    closeNewTicketModal();
    renderTickets();
  } catch (error) {
    alert('Error al guardar el ticket: ' + error.message);
  }
}

// ===================== FUNCIONES DEL MODAL DE CAMBIO DE ESTADO =====================

function openChangeStateModal(ticket) {
  ticketToChange = ticket;
  document.getElementById('change-estado').value = '';
  changeFileName.textContent = 'Selecciona documento';
  if (changeQuill) changeQuill.setText('');
  modalManager.open('changeStateModal');
}

function closeChangeStateModal() {
  modalManager.close('changeStateModal');
  ticketToChange = null;
}

function handleChangeStateSubmit(e) {
  e.preventDefault();
  
  if (!ticketToChange) return;
  
  const formData = new FormData(e.target);
  const nuevoEstado = formData.get('estado');
  const descripcion = changeQuill ? changeQuill.root.innerHTML : '';
  const file = changeFileInput.files[0];
  
  if (!nuevoEstado) {
    alert('Por favor seleccione un estado');
    return;
  }
  
  try {
    // Cambiar estado
    const mensaje = `Se cambió el estado a ${getStatusLabel(nuevoEstado).toLowerCase()}`;
    ticketService.changeTicketStatus(ticketToChange.id, nuevoEstado, mensaje);
    
    // Agregar descripción de atención
    if (descripcion) {
      ticketService.addAttentionDescription(
        ticketToChange.id,
        descripcion,
        file ? file.name : null
      );
    }
    
    closeChangeStateModal();
    renderTickets();
    showTicketUpdatedModal();
  } catch (error) {
    alert('Error al actualizar el estado: ' + error.message);
  }
}

// ===================== FUNCIONES DEL MODAL DETALLE =====================

function cambiarEstadoTicket(nuevoEstado) {
  const ticketId = modalManager.currentTicketId;
  if (!ticketId) return;
  
  const estadosLabels = {
    'cerrados': 'cerrado',
    'rechazados': 'rechazado',
    'eliminados': 'eliminado'
  };
  
  if (confirm(`¿Estás seguro de que quieres ${estadosLabels[nuevoEstado]} este ticket?`)) {
    try {
      ticketService.changeTicketStatus(ticketId, nuevoEstado);
      modalManager.close('ticketModal');
      renderTickets();
      alert(`Ticket ${estadosLabels[nuevoEstado]} exitosamente`);
    } catch (error) {
      alert('Error al cambiar el estado: ' + error.message);
    }
  }
}

// ===================== FUNCIONES DE TARJETAS MÓVILES =====================

function refreshTicketsCards() {
  const tickets = ticketService.filterTickets({
    status: currentStatus,
    searchTerm: currentTerm
  });
  renderTicketsCards(tickets);
  attachCardActionListeners();
}

function attachCardActionListeners() {
  document.querySelectorAll('#tickets-cards .btn-view').forEach(btn => {
    btn.onclick = function(e) {
      e.preventDefault();
      const id = Number(btn.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) modalManager.openTicketDetail(t);
    };
  });
  
  document.querySelectorAll('#tickets-cards .btn-historial').forEach(btn => {
    btn.onclick = function(e) {
      e.preventDefault();
      const id = Number(btn.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) modalManager.openHistorial(t);
    };
  });
  
  document.querySelectorAll('#tickets-cards .btn-edit').forEach(btn => {
    btn.onclick = function(e) {
      e.preventDefault();
      const id = Number(btn.getAttribute('data-id'));
      const t = ticketService.getTicketById(id);
      if (t) openChangeStateModal(t);
    };
  });
}

function toggleTicketsTableCards() {
  toggleTableCards('table', 'tickets-cards', refreshTicketsCards);
}

// ===================== EVENT LISTENERS =====================

// Botón Nuevo Ticket
btnNuevoTicket?.addEventListener('click', openNewTicketModal);

// Modales
modalManager.setupClickOutside('newTicketModal');
modalManager.setupClickOutside('historialModal');
modalManager.setupClickOutside('ticketModal');
modalManager.setupClickOutside('changeStateModal');

modalManager.setupCloseButtons('newTicketModal', ['#new-close-x', '#new-cancel']);
modalManager.setupCloseButtons('historialModal', ['#hist-close', '#hist-close-x']);
modalManager.setupCloseButtons('ticketModal', ['#md-close', '#md-close-x']);
modalManager.setupCloseButtons('changeStateModal', ['#change-close-x', '#change-cancel']);

// Submit formularios
newTicketForm?.addEventListener('submit', handleNewTicketSubmit);
changeStateForm?.addEventListener('submit', handleChangeStateSubmit);

// Archivos
setupFileInput('new-documento', 'file-name');
setupFileInput('change-documento', 'change-file-name');

// Búsqueda
setupSearch('q', (term) => {
  currentTerm = term;
  renderTickets();
});

// Chips de filtro
setupFilterChips((status) => {
  currentStatus = status;
  renderTickets();
});

// Navegación del sidebar
const navTickets = document.querySelector('#view-tickets [data-nav="tickets"]');
const navMonitor = document.querySelector('#view-tickets [data-nav="monitor"]');

navTickets?.addEventListener('click', (e) => {
  const href = navTickets.getAttribute('href') || '';
  if (href.trim() === '#' || href.trim() === '') {
    e.preventDefault();
    panelTitleEl.textContent = 'Listado de tickets asignados';
    document.querySelectorAll('#view-tickets .menu .item').forEach(i => i.classList.remove('active'));
    navTickets.classList.add('active');
    activateChip('cerrados');
    currentStatus = 'cerrados';
    renderTickets();
  }
});

navMonitor?.addEventListener('click', (e) => {
  const href = navMonitor.getAttribute('href') || '';
  if (href.trim() === '#' || href.trim() === '') {
    e.preventDefault();
    panelTitleEl.textContent = 'Monitoreo de tickets';
    document.querySelectorAll('#view-tickets .menu .item').forEach(i => i.classList.remove('active'));
    navMonitor.classList.add('active');
    activateChip('por-cerrar');
    currentStatus = 'por-cerrar';
    renderTickets();
  }
});

// Logout
setupLogout('./login.html');

// Botones del modal de detalle
document.getElementById('md-descargar')?.addEventListener('click', () => {
  const actions = document.querySelector('#ticketModal .dialog-actions');
  if (actions) actions.style.display = 'none';
  window.print();
  setTimeout(() => {
    if (actions) actions.style.display = 'flex';
  }, 100);
});

document.getElementById('md-cerrar-ticket')?.addEventListener('click', () => cambiarEstadoTicket('cerrados'));
document.getElementById('md-rechazar-ticket')?.addEventListener('click', () => cambiarEstadoTicket('rechazados'));
document.getElementById('md-eliminar-ticket')?.addEventListener('click', () => cambiarEstadoTicket('eliminados'));

// ===================== INICIALIZACIÓN =====================

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  
  quill = initQuillEditor('#editor-container', 'Escribe la descripción del ticket...');
  changeQuill = initQuillEditor('#change-editor-container', 'Escribe la descripción del cambio...');
  
  // Inicializar chips
  const active = document.querySelector('#view-tickets .chips .chip.chip-active');
  currentStatus = active?.dataset.status || 'cerrados';
  
  // Renderizar tickets iniciales
  renderTickets();
  
  // Verificar si hay un ticket pendiente por mostrar (desde notificación)
  const ticketToShowId = localStorage.getItem('ticketToShow');
  if (ticketToShowId) {
    const ticket = ticketService.getTicketById(Number(ticketToShowId));
    if (ticket) {
      setTimeout(() => {
        modalManager.openTicketDetail(ticket, true);
      }, 300);
    }
    localStorage.removeItem('ticketToShow');
  }
  
  // Escuchar evento personalizado para mostrar detalle de ticket
  window.addEventListener('showTicketDetail', (e) => {
    const ticket = e.detail;
    if (ticket) {
      modalManager.openTicketDetail(ticket, true);
    }
  });
});

// Resize listener
window.addEventListener('resize', toggleTicketsTableCards);
document.querySelectorAll('.chips .chip').forEach(chip => {
  chip.addEventListener('click', () => setTimeout(toggleTicketsTableCards, 0));
});
