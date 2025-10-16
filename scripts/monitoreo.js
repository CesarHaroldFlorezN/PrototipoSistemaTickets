// ===================== MONITOREO LOGIC =====================

// Servicios (expuestos globalmente para el sistema de notificaciones)
const ticketService = new TicketService();
const modalManager = new TicketModalManager(ticketService);
window.ticketService = ticketService;
window.modalManager = modalManager;

// Estado de la aplicación
let currentStatus = 'por-cerrar';
let currentTerm = '';
let currentReassignTicketId = null;
let currentConfirmacionTicket = null;
let quill;

// Referencias DOM
const rowsEl = document.getElementById('rows');
const q = document.getElementById('q');
const qMonitor = document.getElementById('qMonitor');
const btnSearchMonitor = document.getElementById('btnSearchMonitor');
const newTicketModal = document.getElementById('newTicketModal');
const btnNuevoTicket = document.getElementById('btnNuevoTicket');
const ticketModal = document.getElementById('ticketModal');
const historialModal = document.getElementById('historialModal');
const reassignModal = document.getElementById('reassignModal');
const confirmacionModal = document.getElementById('confirmacionModal');
const newTicketForm = document.getElementById('newTicketForm');

// ===================== FUNCIONES DE RENDERIZADO =====================

function renderMonitorTickets() {
  if (!rowsEl) return;

  const cardsEl = document.getElementById('cards');
  
  // Obtener tickets filtrados
  const tickets = ticketService.filterTickets({
    status: currentStatus,
    searchTerm: currentTerm
  });

  // Renderizar filas de tabla
  rowsEl.innerHTML = tickets.map(t => `
    <article class="row" data-status="${t.status}">
      <div class="nro">${t.nro || t.id || '—'}</div>
      <div class="codigo">${t.id || '—'}</div>
      <div class="usuario">${t.usuario || '—'}</div>
      <div class="asunto">${t.asunto || '—'}</div>
      <div class="state">
        <span class="state-badge">${t.getStatusLabel()}</span>
      </div>
      <div class="actions">
        <button class="icon-btn btn-reassign" title="Reasignar" data-id="${t.id}">
          <span class="material-icons">person</span>
        </button>
        <button class="icon-btn btn-view" title="Ver" data-id="${t.id}">
          <span class="material-icons">visibility</span>
        </button>
        <button class="icon-btn btn-historial" title="Historial" data-id="${t.id}">
          <span class="material-icons">history</span>
        </button>
        ${currentStatus === 'cerrados' ? `
        <button class="icon-btn btn-edit" title="Inactivar" data-id="${t.id}">
          <span class="material-icons">block</span>
        </button>` : ''}
      </div>
    </article>`).join('');

  // Renderizar tarjetas
  if (cardsEl) {
    cardsEl.innerHTML = tickets.map(t => `
      <div class="card" data-status="${t.status}">
        <div class="card-header">
          <span class="card-nro">${t.nro || t.id || '—'}</span>
          <span class="card-status state-badge">${t.getStatusLabel()}</span>
        </div>
        <div class="card-body">
          <p><strong>Código:</strong> ${t.id || '—'}</p>
          <p><strong>Usuario:</strong> ${t.usuario || '—'}</p>
          <p><strong>Asunto:</strong> ${t.asunto || '—'}</p>
        </div>
        <div class="card-actions">
          <button class="icon-btn btn-reassign" title="Reasignar" data-id="${t.id}">
            <span class="material-icons">person</span>
          </button>
          <button class="icon-btn btn-view" title="Ver" data-id="${t.id}">
            <span class="material-icons">visibility</span>
          </button>
          <button class="icon-btn btn-historial" title="Historial" data-id="${t.id}">
            <span class="material-icons">history</span>
          </button>
          ${currentStatus === 'cerrados' ? `
          <button class="icon-btn btn-edit" title="Inactivar" data-id="${t.id}">
            <span class="material-icons">block</span>
          </button>` : ''}
        </div>
      </div>`).join('');
  }

  // Alternar visibilidad según el tamaño de la pantalla
  if (window.innerWidth <= 768) {
    rowsEl.parentElement.classList.add('hidden');
    cardsEl?.classList.remove('hidden');
  } else {
    rowsEl.parentElement.classList.remove('hidden');
    cardsEl?.classList.add('hidden');
  }

  updateChipCounts(ticketService.getAllTickets());
  wireModalButtons();
}

function wireModalButtons() {
  // Ver ticket
  document.querySelectorAll('.btn-view').forEach(btn => {
    btn.removeEventListener('click', handleViewClick);
    btn.addEventListener('click', handleViewClick);
  });

  // Historial
  document.querySelectorAll('.btn-historial').forEach(btn => {
    btn.removeEventListener('click', handleHistorialClick);
    btn.addEventListener('click', handleHistorialClick);
  });

  // Reasignar
  document.querySelectorAll('.btn-reassign').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      currentReassignTicketId = e.currentTarget.getAttribute('data-id');
      modalManager.open('reassignModal');
    });
  });

  // Botón de inactivar (block)
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.removeEventListener('click', handleBlockClick);
    btn.addEventListener('click', handleBlockClick);
  });
}

// ===================== MANEJADORES DE EVENTOS =====================

function handleViewClick(e) {
  const id = Number(e.currentTarget.getAttribute('data-id'));
  const ticket = ticketService.getTicketById(id);
  if (ticket) openTicketModal(ticket);
}

function handleHistorialClick(e) {
  const id = Number(e.currentTarget.getAttribute('data-id'));
  const ticket = ticketService.getTicketById(id);
  if (ticket) modalManager.openHistorial(ticket);
}

function handleBlockClick(e) {
  const id = Number(e.currentTarget.getAttribute('data-id'));
  const ticket = ticketService.getTicketById(id);
  if (ticket) openConfirmacionModal(ticket);
}

// ===================== MODAL CONFIRMACIÓN =====================

function openConfirmacionModal(ticket) {
  currentConfirmacionTicket = ticket;
  
  // Llenar datos
  const cfMap = {
    area: document.getElementById('cf-area'),
    fecha: document.getElementById('cf-fecha'),
    tipo: document.getElementById('cf-tipo'),
    asignadoPor: document.getElementById('cf-asignado-por'),
    servicio: document.getElementById('cf-servicio'),
    estado: document.getElementById('cf-estado'),
    requerimiento: document.getElementById('cf-requerimiento'),
    usuario: document.getElementById('cf-usuario'),
    prioridad: document.getElementById('cf-prioridad'),
    descripcion: document.getElementById('cf-descripcion')
  };

  cfMap.area.textContent = ticket.area || '—';
  cfMap.fecha.textContent = ticket.fi || '—';
  cfMap.tipo.textContent = ticket.tipoServicio || '—';
  cfMap.asignadoPor.textContent = ticket.tecnico || 'Sistema';
  cfMap.servicio.textContent = ticket.asunto || '—';
  cfMap.estado.textContent = ticket.getStatusLabel();
  cfMap.requerimiento.textContent = ticket.requerimiento || '—';
  cfMap.usuario.textContent = ticket.usuario || '—';
  cfMap.prioridad.textContent = ticket.getPriorityLabel();
  cfMap.descripcion.innerHTML = ticket.descripcion || '-';

  // Llenar datos de atención
  const atencionDesc = document.getElementById('cf-atencion-descripcion');
  if (atencionDesc) {
    if (ticket.atencion && ticket.atencion.descripcion) {
      atencionDesc.innerHTML = ticket.atencion.descripcion;
    } else {
      atencionDesc.textContent = 'Sin descripción de atención';
    }
  }

  // Manejar documento de atención
  const atencionDoc = document.getElementById('cf-documento-atencion');
  const atencionDocNombre = document.getElementById('cf-documento-nombre');
  if (atencionDoc && atencionDocNombre) {
    if (ticket.atencion && ticket.atencion.documento) {
      atencionDoc.style.display = 'inline-flex';
      atencionDocNombre.textContent = ticket.atencion.documento;
    } else {
      atencionDoc.style.display = 'none';
      atencionDocNombre.textContent = 'Sin documento';
    }
  }

  // Configurar botones
  const btnAceptar = document.getElementById('cf-aceptar');
  const btnAnular = document.getElementById('cf-anular');
  const btnCancelar = document.getElementById('cf-cancelar');
  
  if (btnAceptar) {
    const newBtnAceptar = btnAceptar.cloneNode(true);
    btnAceptar.parentNode.replaceChild(newBtnAceptar, btnAceptar);
    newBtnAceptar.addEventListener('click', () => {
      try {
        ticketService.changeTicketStatus(ticket.id, 'cerrados', 'Se aceptó la solución');
        modalManager.close('confirmacionModal');
        renderMonitorTickets();
        showTicketConfirmedModal();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  if (btnAnular) {
    const newBtnAnular = btnAnular.cloneNode(true);
    btnAnular.parentNode.replaceChild(newBtnAnular, btnAnular);
    newBtnAnular.addEventListener('click', () => {
      try {
        ticketService.changeTicketStatus(ticket.id, 'rechazados', 'Se anuló la solución');
        modalManager.close('confirmacionModal');
        renderMonitorTickets();
        showTicketRejectedModal();
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
  
  if (btnCancelar) {
    const newBtnCancelar = btnCancelar.cloneNode(true);
    btnCancelar.parentNode.replaceChild(newBtnCancelar, btnCancelar);
    newBtnCancelar.addEventListener('click', () => {
      modalManager.close('confirmacionModal');
    });
  }

  modalManager.open('confirmacionModal');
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
      openTicketModal(ticket);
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
      openTicketModal(ticket);
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketCreatedModal');
}

// ===================== MODAL DE CONFIRMACIÓN DE CERRADO =====================

function showTicketConfirmedModal() {
  // Crear modal si no existe
  let modal = document.getElementById('ticketConfirmedModal');
  
  if (!modal) {
    const modalHTML = `
      <div id="ticketConfirmedModal" class="modal hidden" style="display: flex; align-items: center; justify-content: center;">
        <div class="dialog" style="max-width: 450px; text-align: center; padding: 40px 30px;">
          <div style="display: flex; justify-content: center; margin-bottom: 20px;">
            <img src="../assets/images/ticket_verde.png" alt="Ticket confirmado" style="width: 80px; height: auto;">
          </div>
          <p style="font-size: 16px; color: #000; margin-bottom: 30px;">Se ha confirmado el cerrado el ticket</p>
          <div style="display: flex; justify-content: center;">
            <button id="btnCerrarTicketConfirmado" class="btn btn-primary" style="background: #1B368C; color: white; padding: 12px 40px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 500;">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('ticketConfirmedModal');
    
    // Agregar evento al botón Cerrar
    document.getElementById('btnCerrarTicketConfirmado').addEventListener('click', () => {
      modalManager.close('ticketConfirmedModal');
    });
    
    // Cerrar al hacer click fuera del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modalManager.close('ticketConfirmedModal');
      }
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketConfirmedModal');
}

// ===================== MODAL DE ANULACIÓN DE CERRADO =====================

function showTicketRejectedModal() {
  // Crear modal si no existe
  let modal = document.getElementById('ticketRejectedModal');
  
  if (!modal) {
    const modalHTML = `
      <div id="ticketRejectedModal" class="modal hidden" style="display: flex; align-items: center; justify-content: center;">
        <div class="dialog" style="max-width: 450px; text-align: center; padding: 40px 30px;">
          <div style="display: flex; justify-content: center; margin-bottom: 20px;">
            <img src="../assets/images/ticket_rojo.png" alt="Ticket anulado" style="width: 80px; height: auto;">
          </div>
          <p style="font-size: 16px; color: #000; margin-bottom: 30px;">Se ha anulado el cerrado del ticket</p>
          <div style="display: flex; justify-content: center;">
            <button id="btnCerrarTicketAnulado" class="btn btn-primary" style="background: #1B368C; color: white; padding: 12px 40px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 500;">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('ticketRejectedModal');
    
    // Agregar evento al botón Cerrar
    document.getElementById('btnCerrarTicketAnulado').addEventListener('click', () => {
      modalManager.close('ticketRejectedModal');
    });
    
    // Cerrar al hacer click fuera del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modalManager.close('ticketRejectedModal');
      }
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketRejectedModal');
}

// ===================== MODAL DE REASIGNACIÓN =====================

function showTicketReassignedModal() {
  // Crear modal si no existe
  let modal = document.getElementById('ticketReassignedModal');
  
  if (!modal) {
    const modalHTML = `
      <div id="ticketReassignedModal" class="modal hidden" style="display: flex; align-items: center; justify-content: center;">
        <div class="dialog" style="max-width: 450px; text-align: center; padding: 40px 30px;">
          <div style="display: flex; justify-content: center; margin-bottom: 20px;">
            <img src="../assets/images/ticket_azul.png" alt="Ticket reasignado" style="width: 80px; height: auto;">
          </div>
          <p style="font-size: 16px; color: #000; margin-bottom: 30px;">El ticket se ha reasignado</p>
          <div style="display: flex; justify-content: center;">
            <button id="btnAceptarTicketReasignado" class="btn btn-primary" style="background: #1B368C; color: white; padding: 12px 40px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 500;">
              Aceptar
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('ticketReassignedModal');
    
    // Agregar evento al botón Aceptar
    document.getElementById('btnAceptarTicketReasignado').addEventListener('click', () => {
      modalManager.close('ticketReassignedModal');
    });
    
    // Cerrar al hacer click fuera del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modalManager.close('ticketReassignedModal');
      }
    });
  }
  
  // Mostrar el modal
  modalManager.open('ticketReassignedModal');
}

// ===================== MODAL VER TICKET =====================

function openTicketModal(ticket) {
  const mdMap = {
    area: document.getElementById('md-area'),
    fecha: document.getElementById('md-fecha'),
    tipo: document.getElementById('md-tipo'),
    asignadoPor: document.getElementById('md-asignado-por'),
    servicio: document.getElementById('md-servicio'),
    estado: document.getElementById('md-estado'),
    requerimiento: document.getElementById('md-requerimiento'),
    usuario: document.getElementById('md-usuario'),
    prioridad: document.getElementById('md-prioridad'),
    descripcion: document.getElementById('md-descripcion')
  };

  mdMap.area.textContent = ticket.area || '—';
  mdMap.fecha.textContent = ticket.fi || '—';
  mdMap.tipo.textContent = ticket.tipoServicio || '—';
  mdMap.asignadoPor.textContent = ticket.tecnico || 'Sistema';
  mdMap.servicio.textContent = ticket.asunto || '—';
  mdMap.estado.textContent = ticket.getStatusLabel();
  mdMap.requerimiento.textContent = ticket.requerimiento || '—';
  mdMap.usuario.textContent = ticket.usuario || '—';
  mdMap.prioridad.textContent = ticket.getPriorityLabel();
  mdMap.descripcion.innerHTML = ticket.descripcion || 'Sin descripción';

  modalManager.open('ticketModal');
}

// ===================== MODAL NUEVO TICKET =====================

function openNewTicketModal() {
  document.getElementById('new-title').textContent = 'Nuevo ticket';
  modalManager.open('newTicketModal');
  newTicketForm.reset();
  if (quill) quill.setText('');
  document.getElementById('file-name').textContent = 'Selecciona documento';
}

function closeNewTicketModal() {
  modalManager.close('newTicketModal');
}

function handleNewTicketSubmit(e) {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const ticketData = {
    area: formData.get('area').trim(),
    asunto: formData.get('servicio').trim(),
    tipoServicio: formData.get('tipoServicio').trim(),
    requerimiento: formData.get('requerimiento').trim(),
    prioridad: formData.get('prioridad'),
    descripcion: quill ? quill.root.innerHTML : '',
    documento: document.getElementById('new-documento').files[0]?.name || null,
    usuario: 'Marlon Mejía'
  };
  
  if (!ticketData.area || !ticketData.asunto || !ticketData.tipoServicio || 
      !ticketData.requerimiento || !ticketData.prioridad) {
    alert('Por favor complete todos los campos requeridos');
    return;
  }
  
  try {
    const newTicket = ticketService.createTicket(ticketData);
    closeNewTicketModal();
    renderMonitorTickets();
    showTicketCreatedModal(newTicket);
  } catch (error) {
    alert('Error al crear el ticket: ' + error.message);
  }
}

// ===================== EVENT LISTENERS =====================

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar funciones base
  initMobileMenu();
  quill = initQuillEditor('#editor-container', 'Escribe la descripción del ticket...');
  
  // Primera renderización de tickets
  renderMonitorTickets();

  // Configurar chips
  setupFilterChips((status) => {
    currentStatus = status;
    renderMonitorTickets();
  });

  // Configurar modales
  modalManager.setupClickOutside('newTicketModal');
  modalManager.setupClickOutside('ticketModal');
  modalManager.setupClickOutside('historialModal');
  modalManager.setupClickOutside('reassignModal');
  modalManager.setupClickOutside('confirmacionModal');

  modalManager.setupCloseButtons('newTicketModal', ['#new-close-x', '#new-cancel']);
  modalManager.setupCloseButtons('ticketModal', ['.dialog-head .icon-btn', '.btn-primary-ui']);
  modalManager.setupCloseButtons('historialModal', ['.dialog-head .icon-btn', '.btn-primary-ui']);
  modalManager.setupCloseButtons('reassignModal', ['#reassign-close-x', '#reassign-cancel']);
  modalManager.setupCloseButtons('confirmacionModal', ['#confirm-close-x']);

  // Botones principales
  btnNuevoTicket?.addEventListener('click', openNewTicketModal);

  // Búsqueda
  setupSearch('q', (term) => {
    currentTerm = term;
    renderMonitorTickets();
  });

  setupSearch('qMonitor', (term) => {
    currentTerm = term;
    renderMonitorTickets();
  });

  btnSearchMonitor?.addEventListener('click', () => {
    currentTerm = (qMonitor?.value || '').toLowerCase().trim();
    renderMonitorTickets();
  });

  // Submit formulario nuevo ticket
  newTicketForm?.addEventListener('submit', handleNewTicketSubmit);

  // Cambio de archivo
  setupFileInput('new-documento', 'file-name');

  // Confirmar reasignación
  document.getElementById('reassign-confirm')?.addEventListener('click', () => {
    const tech = document.getElementById('reassign-select').value;
    if (!tech) {
      alert('Seleccione un técnico de soporte.');
      return;
    }

    try {
      ticketService.reassignTicket(Number(currentReassignTicketId), tech);
      modalManager.close('reassignModal');
      renderMonitorTickets();
      showTicketReassignedModal();
    } catch (error) {
      alert('Error al reasignar: ' + error.message);
    }
  });

  // Botón descargar del modal ticketModal
  setupModalPrint('md-descargar', 'ticketModal');

  // Botón descargar del modal confirmación
  document.getElementById('cf-descargar')?.addEventListener('click', () => {
    const allActions = document.querySelectorAll('#confirmacionModal .dialog-actions');
    allActions.forEach(action => action.style.display = 'none');
    window.print();
    setTimeout(() => {
      allActions.forEach(action => action.style.display = 'flex');
    }, 100);
  });

  // Logout
  setupLogout('./login.html');
});

// Resize listener
window.addEventListener('resize', renderMonitorTickets);
