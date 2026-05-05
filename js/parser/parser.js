// ═══════════════════════════════════════
// JRE Visualizer — Java Parser (AST Builder)
// ═══════════════════════════════════════

import { TokenType } from './tokenizer.js';

export class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  current() { return this.tokens[this.pos]; }
  peek(offset = 1) { return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1]; }

  advance() {
    const t = this.tokens[this.pos];
    this.pos++;
    return t;
  }

  expect(type, msg) {
    const t = this.current();
    if (t.type !== type) throw new Error(`Parse error line ${t.line}: expected ${msg || type}, got ${t.type}(${t.value})`);
    return this.advance();
  }

  match(type, value) {
    const t = this.current();
    if (t.type === type && (value === undefined || t.value === value)) { this.advance(); return true; }
    return false;
  }

  check(type, value) {
    const t = this.current();
    return t.type === type && (value === undefined || t.value === value);
  }

  parse() {
    const classes = [];
    while (!this.check(TokenType.EOF)) {
      this.skipModifiers();
      if (this.check(TokenType.KEYWORD, 'class')) {
        classes.push(this.parseClass());
      } else {
        this.advance();
      }
    }
    return { type: 'Program', classes, line: 1 };
  }

  skipModifiers() {
    const mods = [];
    while (this.check(TokenType.MODIFIER)) {
      mods.push(this.advance().value);
    }
    return mods;
  }

  parseClass() {
    const line = this.current().line;
    this.expect(TokenType.KEYWORD, 'class');
    const name = this.expect(TokenType.IDENTIFIER, 'class name').value;
    let superClass = null;
    if (this.check(TokenType.KEYWORD, 'extends')) {
      this.advance();
      superClass = this.expect(TokenType.IDENTIFIER).value;
    }
    // skip implements
    if (this.check(TokenType.KEYWORD, 'implements')) {
      this.advance();
      while (!this.check(TokenType.LBRACE) && !this.check(TokenType.EOF)) this.advance();
    }
    this.expect(TokenType.LBRACE, '{');
    const fields = [], methods = [], constructors = [];
    while (!this.check(TokenType.RBRACE) && !this.check(TokenType.EOF)) {
      this.parseClassMember(name, fields, methods, constructors);
    }
    this.expect(TokenType.RBRACE, '}');
    return { type: 'ClassDeclaration', name, superClass, fields, methods, constructors, line };
  }

  parseClassMember(className, fields, methods, constructors) {
    const mods = this.skipModifiers();
    const isStatic = mods.includes('static');

    // Constructor: ClassName(
    if (this.check(TokenType.IDENTIFIER, className) && this.peek().type === TokenType.LPAREN) {
      constructors.push(this.parseConstructor(className, mods));
      return;
    }

    // Method or Field: need a type
    const returnType = this.parseType();
    if (!returnType) { this.advance(); return; }

    const name = this.expect(TokenType.IDENTIFIER, 'member name').value;

    if (this.check(TokenType.LPAREN)) {
      methods.push(this.parseMethod(name, returnType, isStatic, mods));
    } else {
      fields.push(this.parseFieldDecl(name, returnType, isStatic, mods));
    }
  }

  parseType() {
    if (this.check(TokenType.TYPE)) {
      let t = this.advance().value;
      if (this.check(TokenType.LBRACKET)) { this.advance(); this.expect(TokenType.RBRACKET); t += '[]'; }
      return t;
    }
    if (this.check(TokenType.IDENTIFIER)) {
      let t = this.current().value;
      // Check if next token suggests this is a type (followed by identifier or [])
      const next = this.peek();
      if (next.type === TokenType.IDENTIFIER || next.type === TokenType.LBRACKET) {
        this.advance();
        if (this.check(TokenType.LBRACKET)) { this.advance(); this.expect(TokenType.RBRACKET); t += '[]'; }
        return t;
      }
    }
    if (this.check(TokenType.KEYWORD, 'void')) { this.advance(); return 'void'; }
    return null;
  }

  parseFieldDecl(name, fieldType, isStatic, mods) {
    const line = this.tokens[this.pos - 1].line;
    let init = null;
    if (this.match(TokenType.ASSIGN)) {
      init = this.parseExpression();
    }
    this.match(TokenType.SEMICOLON);
    return { type: 'FieldDeclaration', name, fieldType, initializer: init, isStatic, line };
  }

  parseConstructor(className, mods) {
    const line = this.current().line;
    this.advance(); // class name
    this.expect(TokenType.LPAREN);
    const params = this.parseParams();
    this.expect(TokenType.RPAREN);
    const body = this.parseBlock();
    return { type: 'ConstructorDeclaration', name: className, params, body, line };
  }

  parseMethod(name, returnType, isStatic, mods) {
    const line = this.tokens[this.pos - 1].line;
    this.expect(TokenType.LPAREN);
    const params = this.parseParams();
    this.expect(TokenType.RPAREN);
    const body = this.parseBlock();
    return { type: 'MethodDeclaration', name, returnType, params, isStatic, body, line };
  }

  parseParams() {
    const params = [];
    if (this.check(TokenType.RPAREN)) return params;
    do {
      const type = this.parseType() || 'Object';
      let name = '';
      if (this.check(TokenType.IDENTIFIER)) name = this.advance().value;
      params.push({ type, name });
    } while (this.match(TokenType.COMMA));
    return params;
  }

  parseBlock() {
    const line = this.current().line;
    this.expect(TokenType.LBRACE, '{');
    const stmts = [];
    while (!this.check(TokenType.RBRACE) && !this.check(TokenType.EOF)) {
      const s = this.parseStatement();
      if (s) stmts.push(s);
    }
    this.expect(TokenType.RBRACE, '}');
    return { type: 'Block', statements: stmts, line };
  }

  parseStatement() {
    const t = this.current();

    if (t.type === TokenType.KEYWORD) {
      switch (t.value) {
        case 'if': return this.parseIf();
        case 'for': return this.parseFor();
        case 'while': return this.parseWhile();
        case 'return': return this.parseReturn();
        case 'new': return this.parseExpressionStatement();
        case 'this': {
          if (this.peek().type === TokenType.LPAREN) return this.parseThisConstructorCall();
          return this.parseExpressionStatement();
        }
        case 'break': { const line = this.advance().line; this.match(TokenType.SEMICOLON); return { type: 'BreakStatement', line }; }
        case 'continue': { const line = this.advance().line; this.match(TokenType.SEMICOLON); return { type: 'ContinueStatement', line }; }
        default: this.advance(); return null;
      }
    }

    // Variable declaration: Type name = ...
    if ((t.type === TokenType.TYPE || t.type === TokenType.IDENTIFIER) && this.isVarDecl()) {
      return this.parseVarDecl();
    }

    return this.parseExpressionStatement();
  }

  isVarDecl() {
    let i = this.pos;
    const t = this.tokens[i];
    // Type identifier
    if (t.type !== TokenType.TYPE && t.type !== TokenType.IDENTIFIER) return false;
    i++;
    // Skip []
    if (this.tokens[i] && this.tokens[i].type === TokenType.LBRACKET) {
      i++;
      if (this.tokens[i] && this.tokens[i].type === TokenType.RBRACKET) i++;
    }
    // Must be followed by identifier
    return this.tokens[i] && this.tokens[i].type === TokenType.IDENTIFIER &&
      this.tokens[i + 1] && (this.tokens[i + 1].type === TokenType.ASSIGN ||
        this.tokens[i + 1].type === TokenType.SEMICOLON || this.tokens[i + 1].type === TokenType.COMMA);
  }

  parseVarDecl() {
    const line = this.current().line;
    let varType = this.advance().value;
    if (this.check(TokenType.LBRACKET)) { this.advance(); this.expect(TokenType.RBRACKET); varType += '[]'; }
    const name = this.expect(TokenType.IDENTIFIER, 'variable name').value;
    let init = null;
    if (this.match(TokenType.ASSIGN)) {
      init = this.parseExpression();
    }
    this.match(TokenType.SEMICOLON);
    return { type: 'VariableDeclaration', varType, name, initializer: init, line };
  }

  parseExpressionStatement() {
    const line = this.current().line;
    const expr = this.parseExpression();
    this.match(TokenType.SEMICOLON);
    return { type: 'ExpressionStatement', expression: expr, line };
  }

  parseIf() {
    const line = this.advance().line; // consume 'if'
    this.expect(TokenType.LPAREN);
    const condition = this.parseExpression();
    this.expect(TokenType.RPAREN);
    const then = this.check(TokenType.LBRACE) ? this.parseBlock() : this.wrapStatement(this.parseStatement());
    let elseBlock = null;
    if (this.check(TokenType.KEYWORD, 'else')) {
      this.advance();
      elseBlock = this.check(TokenType.LBRACE) ? this.parseBlock() : this.check(TokenType.KEYWORD, 'if') ? this.wrapStatement(this.parseIf()) : this.wrapStatement(this.parseStatement());
    }
    return { type: 'IfStatement', condition, then, elseBlock, line };
  }

  wrapStatement(s) {
    if (!s) return { type: 'Block', statements: [], line: 0 };
    if (s.type === 'Block') return s;
    return { type: 'Block', statements: [s], line: s.line };
  }

  parseFor() {
    const line = this.advance().line;
    this.expect(TokenType.LPAREN);
    let init = null;
    if (!this.check(TokenType.SEMICOLON)) {
      init = (this.check(TokenType.TYPE) || (this.check(TokenType.IDENTIFIER) && this.isVarDecl())) ? this.parseVarDecl() : this.parseExpression();
      if (init.type !== 'VariableDeclaration') this.match(TokenType.SEMICOLON);
    } else { this.advance(); }
    let condition = null;
    if (!this.check(TokenType.SEMICOLON)) condition = this.parseExpression();
    this.expect(TokenType.SEMICOLON);
    let update = null;
    if (!this.check(TokenType.RPAREN)) update = this.parseExpression();
    this.expect(TokenType.RPAREN);
    const body = this.check(TokenType.LBRACE) ? this.parseBlock() : this.wrapStatement(this.parseStatement());
    return { type: 'ForStatement', init, condition, update, body, line };
  }

  parseWhile() {
    const line = this.advance().line;
    this.expect(TokenType.LPAREN);
    const condition = this.parseExpression();
    this.expect(TokenType.RPAREN);
    const body = this.check(TokenType.LBRACE) ? this.parseBlock() : this.wrapStatement(this.parseStatement());
    return { type: 'WhileStatement', condition, body, line };
  }

  parseReturn() {
    const line = this.advance().line;
    let value = null;
    if (!this.check(TokenType.SEMICOLON)) value = this.parseExpression();
    this.match(TokenType.SEMICOLON);
    return { type: 'ReturnStatement', value, line };
  }

  parseThisConstructorCall() {
    const line = this.current().line;
    this.advance(); // 'this'
    this.expect(TokenType.LPAREN);
    const args = this.parseArgList();
    this.expect(TokenType.RPAREN);
    this.match(TokenType.SEMICOLON);
    return { type: 'ThisConstructorCall', args, line };
  }

  // ── Expression Parsing (Precedence Climbing) ──
  parseExpression() { return this.parseAssignment(); }

  parseAssignment() {
    const expr = this.parseOr();
    if (this.check(TokenType.ASSIGN) || this.check(TokenType.PLUS_ASSIGN) ||
        this.check(TokenType.MINUS_ASSIGN) || this.check(TokenType.STAR_ASSIGN) ||
        this.check(TokenType.SLASH_ASSIGN)) {
      const op = this.advance();
      const value = this.parseAssignment();
      return { type: 'Assignment', target: expr, operator: op.value, value, line: op.line };
    }
    return expr;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.check(TokenType.OR)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: '||', right: this.parseAnd(), line: op.line };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseEquality();
    while (this.check(TokenType.AND)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: '&&', right: this.parseEquality(), line: op.line };
    }
    return left;
  }

  parseEquality() {
    let left = this.parseComparison();
    while (this.check(TokenType.EQUALS) || this.check(TokenType.NOT_EQUALS)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: op.value, right: this.parseComparison(), line: op.line };
    }
    return left;
  }

  parseComparison() {
    let left = this.parseAddSub();
    while (this.check(TokenType.LESS) || this.check(TokenType.GREATER) ||
           this.check(TokenType.LESS_EQUAL) || this.check(TokenType.GREATER_EQUAL)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: op.value, right: this.parseAddSub(), line: op.line };
    }
    return left;
  }

  parseAddSub() {
    let left = this.parseMulDiv();
    while (this.check(TokenType.PLUS) || this.check(TokenType.MINUS)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: op.value, right: this.parseMulDiv(), line: op.line };
    }
    return left;
  }

  parseMulDiv() {
    let left = this.parseUnary();
    while (this.check(TokenType.STAR) || this.check(TokenType.SLASH) || this.check(TokenType.PERCENT)) {
      const op = this.advance();
      left = { type: 'BinaryExpression', left, operator: op.value, right: this.parseUnary(), line: op.line };
    }
    return left;
  }

  parseUnary() {
    if (this.check(TokenType.MINUS) || this.check(TokenType.NOT)) {
      const op = this.advance();
      return { type: 'UnaryExpression', operator: op.value, operand: this.parseUnary(), prefix: true, line: op.line };
    }
    if (this.check(TokenType.INCREMENT) || this.check(TokenType.DECREMENT)) {
      const op = this.advance();
      return { type: 'UnaryExpression', operator: op.value, operand: this.parsePostfix(), prefix: true, line: op.line };
    }
    // Cast expression: (Type) expr
    if (this.check(TokenType.LPAREN) && this.peek().type === TokenType.TYPE && this.peek(2).type === TokenType.RPAREN) {
      this.advance(); this.advance(); this.advance();
      return this.parseUnary();
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let expr = this.parsePrimary();

    while (true) {
      if (this.check(TokenType.DOT)) {
        this.advance();
        const name = this.expect(TokenType.IDENTIFIER, 'field/method name').value;
        if (this.check(TokenType.LPAREN)) {
          this.advance();
          const args = this.parseArgList();
          this.expect(TokenType.RPAREN);
          expr = { type: 'MethodCall', object: expr, method: name, args, line: expr.line };
        } else {
          expr = { type: 'FieldAccess', object: expr, field: name, line: expr.line };
        }
      } else if (this.check(TokenType.LBRACKET)) {
        this.advance();
        const index = this.parseExpression();
        this.expect(TokenType.RBRACKET);
        expr = { type: 'ArrayAccess', array: expr, index, line: expr.line };
      } else if (this.check(TokenType.INCREMENT) || this.check(TokenType.DECREMENT)) {
        const op = this.advance();
        expr = { type: 'UnaryExpression', operator: op.value, operand: expr, prefix: false, line: op.line };
      } else {
        break;
      }
    }
    return expr;
  }

  parsePrimary() {
    const t = this.current();

    if (t.type === TokenType.NUMBER) { this.advance(); return { type: 'Literal', value: t.value, litType: Number.isInteger(t.value) ? 'int' : 'double', line: t.line }; }
    if (t.type === TokenType.STRING) { this.advance(); return { type: 'Literal', value: t.value, litType: 'String', line: t.line }; }
    if (t.type === TokenType.CHAR) { this.advance(); return { type: 'Literal', value: t.value, litType: 'char', line: t.line }; }
    if (t.type === TokenType.BOOLEAN) { this.advance(); return { type: 'Literal', value: t.value, litType: 'boolean', line: t.line }; }
    if (t.type === TokenType.NULL) { this.advance(); return { type: 'Literal', value: null, litType: 'null', line: t.line }; }

    if (t.type === TokenType.KEYWORD && t.value === 'this') {
      this.advance();
      return { type: 'ThisExpression', line: t.line };
    }

    if (t.type === TokenType.KEYWORD && t.value === 'new') {
      return this.parseNew();
    }

    if (t.type === TokenType.IDENTIFIER) {
      this.advance();
      // Function call
      if (this.check(TokenType.LPAREN)) {
        this.advance();
        const args = this.parseArgList();
        this.expect(TokenType.RPAREN);
        return { type: 'MethodCall', object: null, method: t.value, args, line: t.line };
      }
      return { type: 'Identifier', name: t.value, line: t.line };
    }

    if (t.type === TokenType.LPAREN) {
      this.advance();
      const expr = this.parseExpression();
      this.expect(TokenType.RPAREN);
      return expr;
    }

    // Fallback
    this.advance();
    return { type: 'Literal', value: 0, litType: 'int', line: t.line };
  }

  parseNew() {
    const line = this.advance().line; // consume 'new'

    // Handle both TYPE (int, String, etc.) and IDENTIFIER (ClassName)
    let className;
    if (this.check(TokenType.TYPE)) {
      className = this.advance().value;
    } else {
      className = this.expect(TokenType.IDENTIFIER, 'class name').value;
    }

    // Array creation: new int[5] or new String[5]
    if (this.check(TokenType.LBRACKET)) {
      this.advance();
      const size = this.parseExpression();
      this.expect(TokenType.RBRACKET);
      return { type: 'ArrayCreation', elementType: className, size, line };
    }

    // Object creation: new ClassName(args)
    this.expect(TokenType.LPAREN);
    const args = this.parseArgList();
    this.expect(TokenType.RPAREN);
    return { type: 'ObjectCreation', className, args, line };
  }

  // Also handle new Type[size] where Type is a keyword type
  parseArgList() {
    const args = [];
    if (this.check(TokenType.RPAREN)) return args;
    do {
      args.push(this.parseExpression());
    } while (this.match(TokenType.COMMA));
    return args;
  }
}
