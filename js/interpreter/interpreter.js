// ═══════════════════════════════════════
// JRE Visualizer — Interpreter (Execution Engine)
// ═══════════════════════════════════════

import { StackFrame, CallStack } from './environment.js';
import { HeapManager } from './heap-manager.js';

const MAX_STEPS = 10000;

class ReturnSignal {
  constructor(value) { this.value = value; }
}
class BreakSignal {}
class ContinueSignal {}

export class Interpreter {
  constructor() {
    this.callStack = new CallStack();
    this.heap = new HeapManager();
    this.metaspace = new Map(); // className -> { staticFields, methods, loaded }
    this.consoleOutput = [];
    this.snapshots = [];
    this.ast = null;
    this.stepCount = 0;
  }

  run(ast) {
    this.ast = ast;
    this.callStack = new CallStack();
    this.heap = new HeapManager();
    this.metaspace = new Map();
    this.consoleOutput = [];
    this.snapshots = [];
    this.stepCount = 0;
    StackFrame._nextId = 0;

    // Load all classes into metaspace
    for (const cls of ast.classes) {
      this.loadClass(cls);
    }

    // Take initial snapshot
    this.snapshot(ast.classes[0]?.line || 1);

    // Find main method
    let mainClass = null, mainMethod = null;
    for (const cls of ast.classes) {
      for (const m of cls.methods) {
        if (m.name === 'main' && m.isStatic) {
          mainClass = cls; mainMethod = m; break;
        }
      }
      if (mainMethod) break;
    }

    if (!mainMethod) {
      this.consoleOutput.push('Error: No main method found');
      this.snapshot(1);
      return this.snapshots;
    }

    // Push main frame
    const frame = new StackFrame('main(String[] args)', mainClass.name, true);
    this.callStack.push(frame);
    this.snapshot(mainMethod.line);

    // Execute main body
    try {
      this.executeBlock(mainMethod.body, mainClass);
    } catch (e) {
      if (!(e instanceof ReturnSignal)) {
        this.consoleOutput.push(`Runtime Error: ${e.message}`);
        this.snapshot(mainMethod.line);
      }
    }

    // Pop main
    this.callStack.pop();
    this.runGC();
    this.snapshot(mainMethod.body.statements.length > 0 ?
      mainMethod.body.statements[mainMethod.body.statements.length - 1].line :
      mainMethod.line);

    return this.snapshots;
  }

  loadClass(cls) {
    const meta = {
      name: cls.name,
      staticFields: {},
      methods: [],
      constructors: cls.constructors || [],
      fieldDefs: cls.fields || [],
      methodDefs: cls.methods || [],
      loaded: true,
    };

    // Register static fields
    for (const f of cls.fields) {
      if (f.isStatic) {
        meta.staticFields[f.name] = {
          type: f.fieldType,
          value: f.initializer ? this.evalExpression(f.initializer, cls) : this.getDefault(f.fieldType)
        };
      }
    }

    // Register method signatures
    for (const m of cls.methods) {
      meta.methods.push({
        name: m.name,
        returnType: m.returnType,
        params: m.params.map(p => `${p.type} ${p.name}`).join(', '),
        isStatic: m.isStatic,
      });
    }

    this.metaspace.set(cls.name, meta);
  }

  snapshot(line) {
    if (this.stepCount >= MAX_STEPS) return;
    this.stepCount++;

    // Collect all referenced heap IDs from stack
    const refs = this.collectReferences();

    this.snapshots.push({
      line,
      stack: JSON.parse(JSON.stringify(this.callStack.toSnapshot())),
      heap: JSON.parse(JSON.stringify(this.heap.toSnapshot())),
      metaspace: JSON.parse(JSON.stringify(this.getMetaspaceSnapshot())),
      console: [...this.consoleOutput],
      references: JSON.parse(JSON.stringify(refs)),
    });
  }

  collectReferences() {
    const refs = [];
    for (const frame of this.callStack.frames) {
      for (const [varName, info] of frame.locals) {
        if (typeof info.value === 'string' && (info.value.startsWith('obj_') || info.value.startsWith('arr_') || info.value.startsWith('str_'))) {
          refs.push({
            fromFrame: frame.id,
            fromVar: varName,
            toHeapId: info.value,
            type: info.value.startsWith('str_') ? 'string' : info.value.startsWith('arr_') ? 'array' : 'object'
          });
        }
      }
    }
    return refs;
  }

  getMetaspaceSnapshot() {
    const result = {};
    for (const [name, meta] of this.metaspace) {
      result[name] = {
        name: meta.name,
        staticFields: { ...meta.staticFields },
        methods: [...meta.methods],
        loaded: meta.loaded,
      };
    }
    return result;
  }

  getDefault(type) {
    switch (type) {
      case 'int': case 'short': case 'byte': case 'long': return 0;
      case 'double': case 'float': return 0.0;
      case 'boolean': return false;
      case 'char': return '\0';
      case 'String': return null;
      default: return null;
    }
  }

  // ── Execute Statements ──

  executeBlock(block, cls) {
    if (!block || !block.statements) return;
    for (const stmt of block.statements) {
      if (this.stepCount >= MAX_STEPS) return;
      const result = this.executeStatement(stmt, cls);
      if (result instanceof ReturnSignal || result instanceof BreakSignal || result instanceof ContinueSignal) {
        return result;
      }
    }
  }

  executeStatement(stmt, cls) {
    if (this.stepCount >= MAX_STEPS) return;
    if (!stmt) return;

    switch (stmt.type) {
      case 'VariableDeclaration': return this.execVarDecl(stmt, cls);
      case 'ExpressionStatement': return this.execExprStmt(stmt, cls);
      case 'IfStatement': return this.execIf(stmt, cls);
      case 'ForStatement': return this.execFor(stmt, cls);
      case 'WhileStatement': return this.execWhile(stmt, cls);
      case 'ReturnStatement': return this.execReturn(stmt, cls);
      case 'ThisConstructorCall': return this.execThisConstructorCall(stmt, cls);
      case 'BreakStatement': this.snapshot(stmt.line); return new BreakSignal();
      case 'ContinueStatement': this.snapshot(stmt.line); return new ContinueSignal();
      case 'Block': return this.executeBlock(stmt, cls);
      default: return null;
    }
  }

  execVarDecl(stmt, cls) {
    const frame = this.callStack.peek();
    let value = stmt.initializer ? this.evalExpression(stmt.initializer, cls) : this.getDefault(stmt.varType);
    frame.setLocal(stmt.name, stmt.varType, value);
    this.snapshot(stmt.line);
  }

  execExprStmt(stmt, cls) {
    this.evalExpression(stmt.expression, cls);
    this.snapshot(stmt.line);
  }

  execIf(stmt, cls) {
    const cond = this.evalExpression(stmt.condition, cls);
    this.snapshot(stmt.line);
    if (cond) {
      return this.executeBlock(stmt.then, cls);
    } else if (stmt.elseBlock) {
      return this.executeBlock(stmt.elseBlock, cls);
    }
  }

  execFor(stmt, cls) {
    if (stmt.init) {
      if (stmt.init.type === 'VariableDeclaration') {
        this.execVarDecl(stmt.init, cls);
      } else {
        this.evalExpression(stmt.init, cls);
        this.snapshot(stmt.init.line || stmt.line);
      }
    }

    let iterations = 0;
    while (iterations < 1000) {
      if (this.stepCount >= MAX_STEPS) return;
      if (stmt.condition) {
        const cond = this.evalExpression(stmt.condition, cls);
        this.snapshot(stmt.line);
        if (!cond) break;
      }

      const result = this.executeBlock(stmt.body, cls);
      if (result instanceof ReturnSignal) return result;
      if (result instanceof BreakSignal) break;

      if (stmt.update) {
        this.evalExpression(stmt.update, cls);
      }
      iterations++;
    }
  }

  execWhile(stmt, cls) {
    let iterations = 0;
    while (iterations < 1000) {
      if (this.stepCount >= MAX_STEPS) return;
      const cond = this.evalExpression(stmt.condition, cls);
      this.snapshot(stmt.line);
      if (!cond) break;

      const result = this.executeBlock(stmt.body, cls);
      if (result instanceof ReturnSignal) return result;
      if (result instanceof BreakSignal) break;
      iterations++;
    }
  }

  execReturn(stmt, cls) {
    const value = stmt.value ? this.evalExpression(stmt.value, cls) : null;
    this.snapshot(stmt.line);
    throw new ReturnSignal(value);
  }

  execThisConstructorCall(stmt, cls) {
    const frame = this.callStack.peek();
    const objId = frame.objectRef;
    const classDef = this.findClass(frame.className);
    if (!classDef) return;

    const args = stmt.args.map(a => this.evalExpression(a, cls));
    const ctor = this.findConstructor(classDef, args.length);
    if (!ctor) return;

    this.snapshot(stmt.line);
    const newFrame = new StackFrame(`${frame.className}(${ctor.params.map(p => p.type).join(',')})`, frame.className, false, objId);
    for (let i = 0; i < ctor.params.length; i++) {
      newFrame.setLocal(ctor.params[i].name, ctor.params[i].type, args[i] ?? null);
    }
    this.callStack.push(newFrame);
    this.snapshot(ctor.line);

    try {
      this.executeBlock(ctor.body, classDef);
    } catch (e) {
      if (!(e instanceof ReturnSignal)) throw e;
    }
    this.callStack.pop();
  }

  // ── Evaluate Expressions ──

  evalExpression(expr, cls) {
    if (!expr) return null;

    switch (expr.type) {
      case 'Literal': return this.evalLiteral(expr);
      case 'Identifier': return this.evalIdentifier(expr, cls);
      case 'BinaryExpression': return this.evalBinary(expr, cls);
      case 'UnaryExpression': return this.evalUnary(expr, cls);
      case 'Assignment': return this.evalAssignment(expr, cls);
      case 'MethodCall': return this.evalMethodCall(expr, cls);
      case 'ObjectCreation': return this.evalObjectCreation(expr, cls);
      case 'ArrayCreation': return this.evalArrayCreation(expr, cls);
      case 'ArrayAccess': return this.evalArrayAccess(expr, cls);
      case 'FieldAccess': return this.evalFieldAccess(expr, cls);
      case 'ThisExpression': return this.callStack.peek()?.objectRef || null;
      default: return null;
    }
  }

  evalLiteral(expr) {
    if (expr.litType === 'String') {
      return this.heap.internString(expr.value);
    }
    return expr.value;
  }

  evalIdentifier(expr, cls) {
    const frame = this.callStack.peek();
    if (frame && frame.hasLocal(expr.name)) {
      return frame.getLocal(expr.name).value;
    }
    // Check instance fields via this
    if (frame && frame.objectRef) {
      const obj = this.heap.get(frame.objectRef);
      if (obj && obj.fields[expr.name] !== undefined) {
        return obj.fields[expr.name].value;
      }
    }
    // Check static fields
    for (const [_, meta] of this.metaspace) {
      if (meta.staticFields[expr.name] !== undefined) {
        return meta.staticFields[expr.name].value;
      }
    }
    return null;
  }

  evalBinary(expr, cls) {
    let left = this.evalExpression(expr.left, cls);
    let right = this.evalExpression(expr.right, cls);

    // Resolve string values for comparison
    left = this.resolveStringValue(left);
    right = this.resolveStringValue(right);

    switch (expr.operator) {
      case '+':
        if (typeof left === 'string' || typeof right === 'string') {
          return this.heap.internString(String(this.displayValue(left)) + String(this.displayValue(right)));
        }
        return left + right;
      case '-': return left - right;
      case '*': return left * right;
      case '/': return right !== 0 ? (Number.isInteger(left) && Number.isInteger(right) ? Math.floor(left / right) : left / right) : 0;
      case '%': return left % right;
      case '==': return left === right;
      case '!=': return left !== right;
      case '<': return left < right;
      case '>': return left > right;
      case '<=': return left <= right;
      case '>=': return left >= right;
      case '&&': return left && right;
      case '||': return left || right;
      default: return null;
    }
  }

  resolveStringValue(val) {
    if (typeof val === 'string' && val.startsWith('str_')) {
      const obj = this.heap.get(val);
      if (obj && obj.fields.value) return obj.fields.value.value;
    }
    return val;
  }

  displayValue(val) {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'string' && (val.startsWith('obj_') || val.startsWith('arr_') || val.startsWith('str_'))) {
      const obj = this.heap.get(val);
      if (!obj) return 'null';
      if (obj.className === 'String' && obj.fields.value) return obj.fields.value.value;
      if (obj.elements) return `[${obj.elements.join(', ')}]`;
      return `${obj.className}@${val.split('_')[1]}`;
    }
    return val;
  }

  evalUnary(expr, cls) {
    if (expr.prefix) {
      switch (expr.operator) {
        case '-': return -this.evalExpression(expr.operand, cls);
        case '!': return !this.evalExpression(expr.operand, cls);
        case '++': {
          const val = this.evalExpression(expr.operand, cls) + 1;
          this.assignTo(expr.operand, val, cls);
          return val;
        }
        case '--': {
          const val = this.evalExpression(expr.operand, cls) - 1;
          this.assignTo(expr.operand, val, cls);
          return val;
        }
      }
    } else {
      const val = this.evalExpression(expr.operand, cls);
      switch (expr.operator) {
        case '++': this.assignTo(expr.operand, val + 1, cls); return val;
        case '--': this.assignTo(expr.operand, val - 1, cls); return val;
      }
    }
    return null;
  }

  evalAssignment(expr, cls) {
    let value = this.evalExpression(expr.value, cls);
    if (expr.operator !== '=') {
      const current = this.evalExpression(expr.target, cls);
      switch (expr.operator) {
        case '+=':
          if (typeof this.resolveStringValue(current) === 'string' || typeof this.resolveStringValue(value) === 'string') {
            value = this.heap.internString(String(this.displayValue(current)) + String(this.displayValue(value)));
          } else { value = current + value; }
          break;
        case '-=': value = current - value; break;
        case '*=': value = current * value; break;
        case '/=': value = current / value; break;
      }
    }
    this.assignTo(expr.target, value, cls);
    return value;
  }

  assignTo(target, value, cls) {
    const frame = this.callStack.peek();

    if (target.type === 'Identifier') {
      if (frame && frame.hasLocal(target.name)) {
        const info = frame.getLocal(target.name);
        frame.setLocal(target.name, info.type, value);
        return;
      }
      // Instance field
      if (frame && frame.objectRef) {
        const obj = this.heap.get(frame.objectRef);
        if (obj && obj.fields[target.name] !== undefined) {
          obj.fields[target.name].value = value;
          return;
        }
      }
      // Static field
      for (const [_, meta] of this.metaspace) {
        if (meta.staticFields[target.name] !== undefined) {
          meta.staticFields[target.name].value = value;
          return;
        }
      }
      // New local
      if (frame) frame.setLocal(target.name, 'var', value);
    } else if (target.type === 'FieldAccess') {
      const objRef = this.evalExpression(target.object, cls);
      if (objRef && typeof objRef === 'string') {
        const obj = this.heap.get(objRef);
        if (obj) {
          if (obj.fields[target.field]) {
            obj.fields[target.field].value = value;
          } else {
            obj.setField(target.field, 'var', value);
          }
        }
      }
    } else if (target.type === 'ArrayAccess') {
      const arrRef = this.evalExpression(target.array, cls);
      const index = this.evalExpression(target.index, cls);
      if (arrRef && typeof arrRef === 'string') {
        const arr = this.heap.get(arrRef);
        if (arr && arr.elements) arr.elements[index] = value;
      }
    }
  }

  evalMethodCall(expr, cls) {
    // System.out.println
    if (expr.object && expr.object.type === 'FieldAccess' &&
        expr.object.object?.type === 'Identifier' && expr.object.object.name === 'System' &&
        expr.object.field === 'out' && (expr.method === 'println' || expr.method === 'print')) {
      const args = expr.args.map(a => this.evalExpression(a, cls));
      const output = args.map(a => this.displayValue(a)).join('');
      if (expr.method === 'println') this.consoleOutput.push(output);
      else this.consoleOutput.push(output);
      return null;
    }

    // .length on array
    if (expr.method === 'length' && expr.object) {
      const obj = this.evalExpression(expr.object, cls);
      if (typeof obj === 'string') {
        const heapObj = this.heap.get(obj);
        if (heapObj && heapObj.elements) return heapObj.elements.length;
      }
    }

    // .length() on string
    if (expr.method === 'length' && expr.object) {
      const obj = this.evalExpression(expr.object, cls);
      const sv = this.resolveStringValue(obj);
      if (typeof sv === 'string') return sv.length;
    }

    // .equals() on string
    if (expr.method === 'equals' && expr.object) {
      const obj = this.evalExpression(expr.object, cls);
      const arg = this.evalExpression(expr.args[0], cls);
      return this.resolveStringValue(obj) === this.resolveStringValue(arg);
    }

    // .toString()
    if (expr.method === 'toString' && expr.object) {
      const obj = this.evalExpression(expr.object, cls);
      return this.heap.internString(String(this.displayValue(obj)));
    }

    // Instance method call
    if (expr.object) {
      const objRef = this.evalExpression(expr.object, cls);
      if (typeof objRef === 'string') {
        const heapObj = this.heap.get(objRef);
        if (heapObj) {
          const classDef = this.findClass(heapObj.className);
          if (classDef) {
            const method = classDef.methods.find(m => m.name === expr.method && !m.isStatic);
            if (method) {
              return this.callMethod(method, classDef, expr.args.map(a => this.evalExpression(a, cls)), objRef, expr.line);
            }
          }
        }
      }
      // Static method call: ClassName.method()
      if (expr.object.type === 'Identifier') {
        const classDef = this.findClass(expr.object.name);
        if (classDef) {
          const method = classDef.methods.find(m => m.name === expr.method && m.isStatic);
          if (method) {
            return this.callMethod(method, classDef, expr.args.map(a => this.evalExpression(a, cls)), null, expr.line);
          }
        }
      }
      return null;
    }

    // Unqualified method call - look in current class
    const args = expr.args.map(a => this.evalExpression(a, cls));
    const frame = this.callStack.peek();

    // Search in current class
    if (cls) {
      const method = cls.methods.find(m => m.name === expr.method);
      if (method) {
        return this.callMethod(method, cls, args, method.isStatic ? null : frame?.objectRef, expr.line);
      }
    }

    // Search all classes
    for (const c of this.ast.classes) {
      const method = c.methods.find(m => m.name === expr.method);
      if (method) {
        return this.callMethod(method, c, args, method.isStatic ? null : frame?.objectRef, expr.line);
      }
    }

    return null;
  }

  callMethod(method, cls, args, objRef, callLine) {
    const paramStr = method.params.map(p => p.type).join(', ');
    const frameName = `${method.name}(${paramStr || ''})`;
    const frame = new StackFrame(frameName, cls.name, method.isStatic, objRef);

    for (let i = 0; i < method.params.length; i++) {
      frame.setLocal(method.params[i].name, method.params[i].type, args[i] ?? null);
    }

    this.callStack.push(frame);
    this.snapshot(method.line);

    let returnValue = null;
    try {
      this.executeBlock(method.body, cls);
    } catch (e) {
      if (e instanceof ReturnSignal) {
        returnValue = e.value;
      } else throw e;
    }

    this.callStack.pop();
    this.snapshot(callLine);
    return returnValue;
  }

  evalObjectCreation(expr, cls) {
    const classDef = this.findClass(expr.className);
    if (!classDef) {
      // Unknown class - just create a basic object
      const id = this.heap.allocateObject(expr.className);
      this.snapshot(expr.line);
      return id;
    }

    // Allocate object on heap with instance fields
    const fields = {};
    for (const f of classDef.fields) {
      if (!f.isStatic) {
        fields[f.name] = {
          type: f.fieldType,
          value: f.initializer ? this.evalExpression(f.initializer, cls) : this.getDefault(f.fieldType)
        };
      }
    }
    const objId = this.heap.allocateObject(expr.className, fields);

    // Call constructor if exists
    const args = expr.args.map(a => this.evalExpression(a, cls));
    const ctor = this.findConstructor(classDef, args.length);

    if (ctor) {
      const paramStr = ctor.params.map(p => p.type).join(', ');
      const frame = new StackFrame(`${expr.className}(${paramStr})`, expr.className, false, objId);
      for (let i = 0; i < ctor.params.length; i++) {
        frame.setLocal(ctor.params[i].name, ctor.params[i].type, args[i] ?? null);
      }
      this.callStack.push(frame);
      this.snapshot(ctor.line);

      try {
        this.executeBlock(ctor.body, classDef);
      } catch (e) {
        if (!(e instanceof ReturnSignal)) throw e;
      }

      this.callStack.pop();
    }

    this.snapshot(expr.line);
    return objId;
  }

  evalArrayCreation(expr, cls) {
    const size = this.evalExpression(expr.size, cls);
    const id = this.heap.allocateArray(expr.elementType, size);
    this.snapshot(expr.line);
    return id;
  }

  evalArrayAccess(expr, cls) {
    const arrRef = this.evalExpression(expr.array, cls);
    const index = this.evalExpression(expr.index, cls);
    if (typeof arrRef === 'string') {
      const arr = this.heap.get(arrRef);
      if (arr && arr.elements) return arr.elements[index] ?? null;
    }
    return null;
  }

  evalFieldAccess(expr, cls) {
    // array.length
    if (expr.field === 'length' && expr.object) {
      const objRef = this.evalExpression(expr.object, cls);
      if (typeof objRef === 'string') {
        const arr = this.heap.get(objRef);
        if (arr && arr.elements) return arr.elements.length;
      }
    }

    const objRef = this.evalExpression(expr.object, cls);
    if (typeof objRef === 'string') {
      const obj = this.heap.get(objRef);
      if (obj && obj.fields[expr.field]) return obj.fields[expr.field].value;
    }

    // Could be a static reference: ClassName.field
    if (expr.object.type === 'Identifier') {
      const meta = this.metaspace.get(expr.object.name);
      if (meta && meta.staticFields[expr.field] !== undefined) {
        return meta.staticFields[expr.field].value;
      }
    }

    return null;
  }

  findClass(name) {
    if (!this.ast) return null;
    return this.ast.classes.find(c => c.name === name) || null;
  }

  findConstructor(classDef, argCount) {
    if (!classDef.constructors || classDef.constructors.length === 0) return null;
    return classDef.constructors.find(c => c.params.length === argCount) ||
           classDef.constructors[0];
  }

  runGC() {
    const referencedIds = new Set();
    for (const frame of this.callStack.frames) {
      for (const [_, info] of frame.locals) {
        if (typeof info.value === 'string' && (info.value.startsWith('obj_') || info.value.startsWith('arr_') || info.value.startsWith('str_'))) {
          referencedIds.add(info.value);
        }
      }
    }
    // Also check heap object fields for references
    for (const [id, obj] of this.heap.objects) {
      if (referencedIds.has(id) && obj.fields) {
        for (const [_, f] of Object.entries(obj.fields)) {
          if (typeof f.value === 'string' && (f.value.startsWith('obj_') || f.value.startsWith('arr_') || f.value.startsWith('str_'))) {
            referencedIds.add(f.value);
          }
        }
      }
    }
    this.heap.runGC(referencedIds);
  }
}
