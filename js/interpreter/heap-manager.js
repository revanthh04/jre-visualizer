// ═══════════════════════════════════════
// JRE Visualizer — Heap Manager
// ═══════════════════════════════════════

export class HeapObject {
  constructor(id, className, fields = {}) {
    this.id = id;
    this.className = className;
    this.fields = fields; // name -> { type, value }
    this.gcEligible = false;
  }

  setField(name, type, value) {
    this.fields[name] = { type, value };
  }

  getField(name) {
    return this.fields[name];
  }

  toSnapshot() {
    const fields = {};
    for (const [name, info] of Object.entries(this.fields)) {
      fields[name] = { type: info.type, value: info.value };
    }
    return { id: this.id, className: this.className, fields, gcEligible: this.gcEligible, kind: 'object' };
  }
}

export class HeapArray {
  constructor(id, elementType, elements = []) {
    this.id = id;
    this.elementType = elementType;
    this.elements = elements;
    this.gcEligible = false;
  }

  get(index) { return this.elements[index]; }
  set(index, value) { this.elements[index] = value; }
  length() { return this.elements.length; }

  toSnapshot() {
    return { id: this.id, elementType: this.elementType, elements: [...this.elements], gcEligible: this.gcEligible, kind: 'array' };
  }
}

export class HeapManager {
  constructor() {
    this.objects = new Map(); // id -> HeapObject | HeapArray
    this.stringPool = new Map(); // literal -> heap id
    this.nextId = 1;
  }

  allocateObject(className, fields = {}) {
    const id = `obj_${this.nextId++}`;
    const obj = new HeapObject(id, className, fields);
    this.objects.set(id, obj);
    return id;
  }

  allocateArray(elementType, size, defaultValue = null) {
    const id = `arr_${this.nextId++}`;
    const def = defaultValue !== null ? defaultValue : this.getDefault(elementType);
    const elements = new Array(size).fill(def);
    const arr = new HeapArray(id, elementType, elements);
    this.objects.set(id, arr);
    return id;
  }

  internString(value) {
    if (this.stringPool.has(value)) {
      return this.stringPool.get(value);
    }
    const id = `str_${this.nextId++}`;
    const obj = new HeapObject(id, 'String', { value: { type: 'String', value } });
    this.objects.set(id, obj);
    this.stringPool.set(value, id);
    return id;
  }

  allocateString(value) {
    // new String() always creates new object (not pooled)
    const id = `str_${this.nextId++}`;
    const obj = new HeapObject(id, 'String', { value: { type: 'String', value } });
    this.objects.set(id, obj);
    return id;
  }

  get(id) {
    return this.objects.get(id);
  }

  getDefault(type) {
    switch (type) {
      case 'int': case 'short': case 'byte': case 'long': return 0;
      case 'double': case 'float': return 0.0;
      case 'boolean': return false;
      case 'char': return '\0';
      default: return null;
    }
  }

  markGCEligible(id) {
    const obj = this.objects.get(id);
    if (obj) obj.gcEligible = true;
  }

  // Check for objects not referenced from stack or other heap objects
  runGC(referencedIds) {
    for (const [id, obj] of this.objects) {
      if (!referencedIds.has(id) && !this.isPooled(id)) {
        obj.gcEligible = true;
      }
    }
  }

  isPooled(id) {
    for (const pid of this.stringPool.values()) {
      if (pid === id) return true;
    }
    return false;
  }

  toSnapshot() {
    const objects = [];
    const arrays = [];
    const pool = {};

    for (const [id, obj] of this.objects) {
      if (obj instanceof HeapArray) {
        arrays.push(obj.toSnapshot());
      } else {
        objects.push(obj.toSnapshot());
      }
    }

    for (const [literal, id] of this.stringPool) {
      pool[literal] = id;
    }

    return { objects, arrays, stringPool: pool };
  }
}
