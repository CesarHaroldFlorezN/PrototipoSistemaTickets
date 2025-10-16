// ===================== MANEJADOR DE MODALES =====================

class ModalManager {
  constructor() {
    this.activeModals = new Set();
  }

  // Abrir modal
  open(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      console.error(`Modal ${modalId} no encontrado`);
      return false;
    }

    modal.classList.remove('hidden');
    this.activeModals.add(modalId);
    
    // Agregar listener para cerrar con Escape
    this._addEscapeListener(modalId);
    
    return true;
  }

  // Cerrar modal
  close(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      console.error(`Modal ${modalId} no encontrado`);
      return false;
    }

    modal.classList.add('hidden');
    this.activeModals.delete(modalId);
    
    return true;
  }

  // Alternar modal
  toggle(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      console.error(`Modal ${modalId} no encontrado`);
      return false;
    }

    if (modal.classList.contains('hidden')) {
      return this.open(modalId);
    } else {
      return this.close(modalId);
    }
  }

  // Verificar si un modal está abierto
  isOpen(modalId) {
    return this.activeModals.has(modalId);
  }

  // Cerrar todos los modales
  closeAll() {
    this.activeModals.forEach(modalId => this.close(modalId));
  }

  // Configurar cierre con click fuera del modal
  setupClickOutside(modalId, dialogClass = '.dialog') {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.close(modalId);
      }
    });
  }

  // Configurar botones de cierre
  setupCloseButtons(modalId, selectors = []) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    selectors.forEach(selector => {
      const buttons = modal.querySelectorAll(selector);
      buttons.forEach(button => {
        button.addEventListener('click', () => this.close(modalId));
      });
    });
  }

  // Listener para cerrar con Escape
  _addEscapeListener(modalId) {
    const listener = (e) => {
      if (e.key === 'Escape' && this.isOpen(modalId)) {
        this.close(modalId);
        document.removeEventListener('keydown', listener);
      }
    };
    document.addEventListener('keydown', listener);
  }
}

// ===================== MODALES ESPECÍFICOS =====================

class TicketModalManager extends ModalManager {
  constructor(ticketService) {
    super();
    this.ticketService = ticketService;
    this.currentTicketId = null;
  }

  // Abrir modal de detalle de ticket
  openTicketDetail(ticket, fromNotification = false) {
    this.currentTicketId = ticket.id;
    
    // Cambiar el título según el contexto
    const modalTitle = document.getElementById('md-title');
    if (modalTitle) {
      //modalTitle.textContent = fromNotification ? 'Detalle del ticket' : 'Detalle de atención';
      modalTitle.textContent = 'Detalle del ticket';
    }

    // Llenar datos del ticket
    this._fillTicketData('md', ticket);

    // Mostrar/ocultar botones según el contexto
    //this._handleTicketButtons(ticket, fromNotification);

    // Mostrar descripción de atención si existe
    if (ticket.atencion && ticket.atencion.descripcion) {
      const atencionEl = document.getElementById('md-descripcion-atencion');
      if (atencionEl) {
        atencionEl.innerHTML = ticket.atencion.descripcion;
      }
    }

    this.open('ticketModal');
  }

  openAtentionDetail(ticket) {
    this.currentTicketId = ticket.id;
    
    // Cambiar el título según el contexto
    const modalTitle = document.getElementById('md-title');
    if (modalTitle) {
      //modalTitle.textContent = fromNotification ? 'Detalle del ticket' : 'Detalle de atención';
      modalTitle.textContent = 'Detalle de atención';
    }

    // Llenar datos del ticket
    this._fillTicketData('md', ticket);

    // Mostrar/ocultar botones según el contexto
    //this._handleTicketButtons(ticket, fromNotification);

    // Mostrar descripción de atención si existe
    if (ticket.atencion && ticket.atencion.descripcion) {
      const atencionEl = document.getElementById('md-descripcion-atencion');
      if (atencionEl) {
        atencionEl.innerHTML = ticket.atencion.descripcion;
      }
    }

    this.open('ticketModal');
  }

  // Abrir modal de historial
  openHistorial(ticket) {
    const historial = ticket.historial || [];
    
    if (historial.length === 0) {
      alert('Este ticket no tiene historial registrado.');
      return;
    }

    const timelineContainer = document.getElementById('timeline-container');
    if (!timelineContainer) return;

    timelineContainer.innerHTML = historial.map(evento => `
      <div class="timeline-item-new">
        <div class="timeline-header">
          <div class="timeline-subtitle">${evento.fecha} - ${evento.accion}</div>
          <button class="timeline-view-btn" title="Ver detalle de atención" data-ticket-id="${ticket.id}">
            <span class="material-icons">search</span>
          </button>
        </div>
        <div class="timeline-message">
          <p>${evento.mensaje}</p>
        </div>
      </div>
    `).join('');

    // Agregar event listeners a los botones de lupa
    timelineContainer.querySelectorAll('.timeline-view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const ticketId = Number(e.currentTarget.getAttribute('data-ticket-id'));
        const t = this.ticketService.getTicketById(ticketId);
        if (t) {
          this.close('historialModal');
          this.openAtentionDetail(t);
        }
      });
    });

    this.open('historialModal');
  }

  // Llenar datos del ticket en el modal
  _fillTicketData(prefix, ticket) {
    const fields = {
      area: ticket.area || '—',
      fecha: ticket.fi || '—',
      tipo: ticket.tipoServicio || '—',
      asignadoPor: ticket.tecnico || 'Sistema',
      servicio: ticket.asunto || '—',
      estado: ticket.getStatusLabel(),
      requerimiento: ticket.requerimiento || '—',
      usuario: ticket.usuario || '—',
      prioridad: ticket.getPriorityLabel(),
      descripcion: ticket.descripcion || 'Sin descripción'
    };

    Object.keys(fields).forEach(key => {
      const element = document.getElementById(`${prefix}-${key}`);
      if (element) {
        if (key === 'descripcion' && ticket.descripcion && ticket.descripcion.includes('<')) {
          element.innerHTML = fields[key];
        } else {
          element.textContent = fields[key];
        }
      }
    });
  }

  // Manejar botones del modal de ticket
  _handleTicketButtons(ticket, fromNotification) {
    const mdCerrarBtn = document.getElementById('md-cerrar-ticket');
    const mdRechazarBtn = document.getElementById('md-rechazar-ticket');
    const mdEliminarBtn = document.getElementById('md-eliminar-ticket');

    if (fromNotification) {
      if (mdCerrarBtn) mdCerrarBtn.style.display = 'none';
      if (mdRechazarBtn) mdRechazarBtn.style.display = 'none';
      if (mdEliminarBtn) mdEliminarBtn.style.display = 'none';
    } else {
      if (mdCerrarBtn) {
        mdCerrarBtn.style.display = (ticket.status === 'por-cerrar') ? 'inline-flex' : 'none';
      }
      if (mdRechazarBtn) {
        mdRechazarBtn.style.display = (ticket.status === 'por-cerrar') ? 'inline-flex' : 'none';
      }
      if (mdEliminarBtn) {
        mdEliminarBtn.style.display = (ticket.status !== 'eliminados') ? 'inline-flex' : 'none';
      }
    }
  }
}

