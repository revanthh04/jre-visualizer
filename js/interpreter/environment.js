// ═══════════════════════════════════════
// JRE Visualizer — Environment (Stack Frames & Scoping)
// ═══════════════════════════════════════

export class StackFrame {
  constructor(methodName, className, isStatic = false, objectRef = null) {
    this.methodName = methodName;
    this.className = className;
    this.isStatic = isStatic;
    this.objectRef = objectRef; // heap ID of 'this'
    this.locals = new Map(); // name -> { type, value }
    this.id = StackFrame._nextId++;
  }

  setLocal(name, type, value) {
    this.locals.set(name, { type, value });
  }

  getLocal(name) {
    return this.locals.get(name);
  }

  hasLocal(name) {
    return this.locals.has(name);
  }

  toSnapshot() {
    const vars = {};
    for (const [name, info] of this.locals) {
      vars[name] = { type: info.type, value: info.value };
    }
    return {
      id: this.id,
      methodName: this.methodName,
      className: this.className,
      isStatic: this.isStatic,
      objectRef: this.objectRef,
      variables: vars,
    };
  }
}

StackFrame._nextId = 0;

export class CallStack {
  constructor() {
    this.frames = [];
  }

  push(frame) {
    this.frames.push(frame);
  }

  pop() {
    return this.frames.pop();
  }

  peek() {
    return this.frames[this.frames.length - 1];
  }

  isEmpty() {
    return this.frames.length === 0;
  }

  size() {
    return this.frames.length;
  }

  toSnapshot() {
    return this.frames.map(f => f.toSnapshot());
  }
}
