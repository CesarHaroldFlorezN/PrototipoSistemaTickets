// ===================== MODELO DE TICKET =====================

class Ticket {
  constructor(data = {}) {
    this.id = data.id || null;
    this.asunto = data.asunto || '';
    this.usuario = data.usuario || '';
    this.fi = data.fi || '';
    this.fc = data.fc || '—';
    this.status = data.status || 'por-cerrar';
    this.area = data.area || '';
    this.tipoServicio = data.tipoServicio || '';
    this.requerimiento = data.requerimiento || '';
    this.prioridad = data.prioridad || '';
    this.descripcion = data.descripcion || '';
    this.documento = data.documento || null;
    this.historial = data.historial || [];
    this.atencion = data.atencion || null;
    this.tecnico = data.tecnico || null;
    this.nro = data.nro || null;
  }

  // Validar que los campos requeridos estén presentes
  validate() {
    const errors = [];

    if (!this.asunto || this.asunto.trim() === '') {
      errors.push('El asunto es requerido');
    }

    if (!this.area || this.area.trim() === '') {
      errors.push('El área es requerida');
    }

    if (!this.tipoServicio || this.tipoServicio.trim() === '') {
      errors.push('El tipo de servicio es requerido');
    }

    if (!this.requerimiento || this.requerimiento.trim() === '') {
      errors.push('El requerimiento es requerido');
    }

    if (!this.prioridad || this.prioridad.trim() === '') {
      errors.push('La prioridad es requerida');
    }

    const validStatuses = ['por-cerrar', 'rechazados', 'cerrados', 'eliminados'];
    if (!validStatuses.includes(this.status)) {
      errors.push('Estado inválido');
    }

    const validPriorities = ['baja', 'media', 'alta', 'urgente'];
    if (this.prioridad && !validPriorities.includes(this.prioridad)) {
      errors.push('Prioridad inválida');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Agregar evento al historial
  addHistoryEvent(accion, mensaje) {
    const evento = {
      fecha: this.getCurrentDateTime(),
      accion: accion,
      mensaje: mensaje
    };
    this.historial.push(evento);
    return evento;
  }

  // Cambiar estado del ticket
  changeStatus(newStatus, mensaje = '') {
    const validStatuses = ['por-cerrar', 'rechazados', 'cerrados', 'eliminados'];
    if (!validStatuses.includes(newStatus)) {
      throw new Error('Estado inválido');
    }

    this.status = newStatus;

    // Actualizar fecha de cierre si se cierra el ticket
    if (newStatus === 'cerrados') {
      this.fc = this.getCurrentDate();
    }

    // Agregar evento al historial
    const accionMap = {
      'por-cerrar': 'APERTURA',
      'rechazados': 'RECHAZO',
      'cerrados': 'CIERRE',
      'eliminados': 'ELIMINACIÓN'
    };

    const mensajeDefault = mensaje || `Se cambió el estado a ${this.getStatusLabel(newStatus)}`;
    this.addHistoryEvent(accionMap[newStatus], mensajeDefault);
  }

  // Reasignar ticket a otro usuario/técnico
  reassign(newUser) {
    this.usuario = newUser;
    this.tecnico = newUser;
    this.addHistoryEvent('REASIGNACIÓN', `Ticket reasignado a ${newUser}`);
  }

  // Obtener etiqueta del estado
  getStatusLabel(status = null) {
    const statusToUse = status || this.status;
    const labels = {
      'por-cerrar': 'Por cerrar',
      'rechazados': 'Rechazado',
      'cerrados': 'Cerrado',
      'eliminados': 'Eliminado'
    };
    return labels[statusToUse] || statusToUse;
  }

  // Obtener etiqueta de prioridad
  getPriorityLabel() {
    if (!this.prioridad) return '—';
    return this.prioridad.charAt(0).toUpperCase() + this.prioridad.slice(1);
  }

  // Obtener fecha actual formateada
  getCurrentDate() {
    return new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  // Obtener fecha y hora actual formateada
  getCurrentDateTime() {
    return new Date().toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Convertir a objeto plano para guardar
  toJSON() {
    return {
      id: this.id,
      asunto: this.asunto,
      usuario: this.usuario,
      fi: this.fi,
      fc: this.fc,
      status: this.status,
      area: this.area,
      tipoServicio: this.tipoServicio,
      requerimiento: this.requerimiento,
      prioridad: this.prioridad,
      descripcion: this.descripcion,
      documento: this.documento,
      historial: this.historial,
      atencion: this.atencion,
      tecnico: this.tecnico,
      nro: this.nro
    };
  }

  // Crear ticket desde objeto plano
  static fromJSON(data) {
    return new Ticket(data);
  }

  // Crear nuevo ticket con valores por defecto
  static create(data) {
    const ticket = new Ticket(data);
    ticket.fi = ticket.getCurrentDate();
    ticket.fc = '—';
    ticket.status = 'por-cerrar';
    ticket.historial = [{
      fecha: ticket.getCurrentDateTime(),
      accion: 'APERTURA',
      mensaje: 'Se abrió el ticket.'
    }];
    return ticket;
  }
}

