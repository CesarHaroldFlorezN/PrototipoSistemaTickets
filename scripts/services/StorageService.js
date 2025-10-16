// ===================== SERVICIO DE ALMACENAMIENTO =====================

class StorageService {
  constructor(storageKey = 'tickets') {
    this.storageKey = storageKey;
    this.storage = window.localStorage;
  }

  // Obtener todos los items
  getAll() {
    try {
      const data = this.storage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error(`Error al leer ${this.storageKey} de localStorage:`, error);
      return [];
    }
  }

  // Guardar todos los items
  saveAll(items) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(items));
      return true;
    } catch (error) {
      console.error(`Error al guardar ${this.storageKey} en localStorage:`, error);
      return false;
    }
  }

  // Obtener un item por ID
  getById(id) {
    const items = this.getAll();
    return items.find(item => item.id === id) || null;
  }

  // Agregar un nuevo item
  add(item) {
    const items = this.getAll();
    items.push(item);
    return this.saveAll(items);
  }

  // Actualizar un item existente
  update(id, updatedItem) {
    const items = this.getAll();
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) {
      console.error(`Item con ID ${id} no encontrado`);
      return false;
    }

    items[index] = { ...items[index], ...updatedItem };
    return this.saveAll(items);
  }

  // Eliminar un item por ID
  delete(id) {
    const items = this.getAll();
    const filteredItems = items.filter(item => item.id !== id);
    
    if (items.length === filteredItems.length) {
      console.error(`Item con ID ${id} no encontrado`);
      return false;
    }

    return this.saveAll(filteredItems);
  }

  // Limpiar todo el almacenamiento
  clear() {
    try {
      this.storage.removeItem(this.storageKey);
      return true;
    } catch (error) {
      console.error(`Error al limpiar ${this.storageKey}:`, error);
      return false;
    }
  }

  // Verificar si existe un item
  exists(id) {
    return this.getById(id) !== null;
  }

  // Contar items
  count() {
    return this.getAll().length;
  }

  // Filtrar items
  filter(predicate) {
    return this.getAll().filter(predicate);
  }

  // Buscar items
  find(predicate) {
    return this.getAll().find(predicate);
  }
}

