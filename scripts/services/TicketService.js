// ===================== SERVICIO DE TICKETS =====================

class TicketService {
  constructor() {
    this.storage = new StorageService('tickets');
  }

  // Obtener todos los tickets
  getAllTickets() {
    const rawTickets = this.storage.getAll();
    return rawTickets.map(data => Ticket.fromJSON(data));
  }

  // Obtener ticket por ID
  getTicketById(id) {
    const data = this.storage.getById(id);
    return data ? Ticket.fromJSON(data) : null;
  }

  // Crear nuevo ticket
  createTicket(ticketData) {
    try {
      // Generar ID único
      const tickets = this.getAllTickets();
      const newId = tickets.length > 0 
        ? Math.max(...tickets.map(t => t.id)) + 1 
        : 1;

      // Crear ticket con valores por defecto
      const ticket = Ticket.create({
        ...ticketData,
        id: newId
      });

      // Validar ticket
      const validation = ticket.validate();
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Guardar ticket
      const success = this.storage.add(ticket.toJSON());
      if (!success) {
        throw new Error('Error al guardar el ticket');
      }

      return ticket;
    } catch (error) {
      console.error('Error al crear ticket:', error);
      throw error;
    }
  }

  // Actualizar ticket existente
  updateTicket(id, updates) {
    try {
      const ticket = this.getTicketById(id);
      if (!ticket) {
        throw new Error('Ticket no encontrado');
      }

      // Aplicar actualizaciones
      Object.assign(ticket, updates);

      // Validar ticket actualizado
      const validation = ticket.validate();
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Guardar cambios
      const success = this.storage.update(id, ticket.toJSON());
      if (!success) {
        throw new Error('Error al actualizar el ticket');
      }

      return ticket;
    } catch (error) {
      console.error('Error al actualizar ticket:', error);
      throw error;
    }
  }

  // Cambiar estado del ticket
  changeTicketStatus(id, newStatus, mensaje = '') {
    try {
      const ticket = this.getTicketById(id);
      if (!ticket) {
        throw new Error('Ticket no encontrado');
      }

      ticket.changeStatus(newStatus, mensaje);
      
      const success = this.storage.update(id, ticket.toJSON());
      if (!success) {
        throw new Error('Error al cambiar estado del ticket');
      }

      return ticket;
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      throw error;
    }
  }

  // Reasignar ticket
  reassignTicket(id, newUser) {
    try {
      const ticket = this.getTicketById(id);
      if (!ticket) {
        throw new Error('Ticket no encontrado');
      }

      ticket.reassign(newUser);
      
      const success = this.storage.update(id, ticket.toJSON());
      if (!success) {
        throw new Error('Error al reasignar el ticket');
      }

      return ticket;
    } catch (error) {
      console.error('Error al reasignar ticket:', error);
      throw error;
    }
  }

  // Agregar evento al historial
  addHistoryEvent(id, accion, mensaje) {
    try {
      const ticket = this.getTicketById(id);
      if (!ticket) {
        throw new Error('Ticket no encontrado');
      }

      ticket.addHistoryEvent(accion, mensaje);
      
      const success = this.storage.update(id, ticket.toJSON());
      if (!success) {
        throw new Error('Error al agregar evento al historial');
      }

      return ticket;
    } catch (error) {
      console.error('Error al agregar evento:', error);
      throw error;
    }
  }

  // Agregar descripción de atención
  addAttentionDescription(id, descripcion, documento = null) {
    try {
      const ticket = this.getTicketById(id);
      if (!ticket) {
        throw new Error('Ticket no encontrado');
      }

      if (!ticket.atencion) {
        ticket.atencion = {};
      }
      
      ticket.atencion.descripcion = descripcion;
      if (documento) {
        ticket.atencion.documento = documento;
      }

      const success = this.storage.update(id, ticket.toJSON());
      if (!success) {
        throw new Error('Error al agregar descripción de atención');
      }

      return ticket;
    } catch (error) {
      console.error('Error al agregar descripción de atención:', error);
      throw error;
    }
  }

  // Eliminar ticket (hard delete)
  deleteTicket(id) {
    return this.storage.delete(id);
  }

  // Filtrar tickets por estado
  getTicketsByStatus(status) {
    return this.getAllTickets().filter(t => t.status === status);
  }

  // Filtrar tickets por usuario
  getTicketsByUser(usuario) {
    return this.getAllTickets().filter(t => t.usuario === usuario);
  }

  // Filtrar tickets por prioridad
  getTicketsByPriority(prioridad) {
    return this.getAllTickets().filter(t => t.prioridad === prioridad);
  }

  // Filtrar tickets por múltiples criterios
  filterTickets(filters = {}) {
    let tickets = this.getAllTickets();

    if (filters.status) {
      tickets = tickets.filter(t => t.status === filters.status);
    }

    if (filters.usuario) {
      tickets = tickets.filter(t => t.usuario === filters.usuario);
    }

    if (filters.prioridad) {
      tickets = tickets.filter(t => t.prioridad === filters.prioridad);
    }

    if (filters.area) {
      tickets = tickets.filter(t => t.area === filters.area);
    }

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      tickets = tickets.filter(t => {
        const searchableText = `
          ${t.id || ''} 
          ${t.nro || ''} 
          ${t.asunto || ''} 
          ${t.usuario || ''} 
          ${t.area || ''} 
          ${t.requerimiento || ''}
        `.toLowerCase();
        return searchableText.includes(term);
      });
    }

    if (filters.fechaDesde) {
      const desde = new Date(filters.fechaDesde);
      tickets = tickets.filter(t => {
        const ticketDate = this.parseDateFromString(t.fi);
        return ticketDate && ticketDate >= desde;
      });
    }

    if (filters.fechaHasta) {
      const hasta = new Date(filters.fechaHasta);
      tickets = tickets.filter(t => {
        const ticketDate = this.parseDateFromString(t.fi);
        return ticketDate && ticketDate <= hasta;
      });
    }

    return tickets;
  }

  // Contar tickets por estado
  countByStatus() {
    const tickets = this.getAllTickets();
    return tickets.reduce((acc, ticket) => {
      acc[ticket.status] = (acc[ticket.status] || 0) + 1;
      return acc;
    }, {
      'por-cerrar': 0,
      'rechazados': 0,
      'cerrados': 0,
      'eliminados': 0
    });
  }

  // Obtener estadísticas de tickets
  getStatistics() {
    const tickets = this.getAllTickets();
    const counts = this.countByStatus();
    
    return {
      total: tickets.length,
      porCerrar: counts['por-cerrar'],
      rechazados: counts['rechazados'],
      cerrados: counts['cerrados'],
      eliminados: counts['eliminados'],
      resueltos: counts['cerrados'],
      pendientes: counts['por-cerrar'] + counts['rechazados'] + counts['eliminados']
    };
  }

  // Obtener usuarios únicos
  getUniqueUsers() {
    const tickets = this.getAllTickets();
    return [...new Set(tickets.map(t => t.usuario).filter(Boolean))];
  }

  // Obtener áreas únicas
  getUniqueAreas() {
    const tickets = this.getAllTickets();
    return [...new Set(tickets.map(t => t.area).filter(Boolean))];
  }

  // Parsear fecha desde string DD/MM/YYYY
  parseDateFromString(dateStr) {
    if (!dateStr || dateStr === '—') return null;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    return new Date(parts[2], parts[1] - 1, parts[0]);
  }

  // Limpiar todos los tickets (usar con precaución)
  clearAllTickets() {
    return this.storage.clear();
  }
}

