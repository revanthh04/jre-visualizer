// ═══════════════════════════════════════
// JRE Visualizer — Java Tokenizer
// ═══════════════════════════════════════

export const TokenType = {
  // Literals
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  CHAR: 'CHAR',
  BOOLEAN: 'BOOLEAN',
  NULL: 'NULL',

  // Identifiers & Keywords
  IDENTIFIER: 'IDENTIFIER',
  KEYWORD: 'KEYWORD',
  TYPE: 'TYPE',
  MODIFIER: 'MODIFIER',

  // Operators
  PLUS: 'PLUS',
  MINUS: 'MINUS',
  STAR: 'STAR',
  SLASH: 'SLASH',
  PERCENT: 'PERCENT',
  ASSIGN: 'ASSIGN',
  PLUS_ASSIGN: 'PLUS_ASSIGN',
  MINUS_ASSIGN: 'MINUS_ASSIGN',
  STAR_ASSIGN: 'STAR_ASSIGN',
  SLASH_ASSIGN: 'SLASH_ASSIGN',
  INCREMENT: 'INCREMENT',
  DECREMENT: 'DECREMENT',
  EQUALS: 'EQUALS',
  NOT_EQUALS: 'NOT_EQUALS',
  LESS: 'LESS',
  GREATER: 'GREATER',
  LESS_EQUAL: 'LESS_EQUAL',
  GREATER_EQUAL: 'GREATER_EQUAL',
  AND: 'AND',
  OR: 'OR',
  NOT: 'NOT',

  // Delimiters
  LPAREN: 'LPAREN',
  RPAREN: 'RPAREN',
  LBRACE: 'LBRACE',
  RBRACE: 'RBRACE',
  LBRACKET: 'LBRACKET',
  RBRACKET: 'RBRACKET',
  SEMICOLON: 'SEMICOLON',
  COMMA: 'COMMA',
  DOT: 'DOT',

  // Special
  EOF: 'EOF',
};

const KEYWORDS = new Set([
  'class', 'new', 'return', 'if', 'else', 'for', 'while', 'do',
  'this', 'super', 'extends', 'implements',
  'break', 'continue', 'switch', 'case', 'default',
  'try', 'catch', 'finally', 'throw', 'throws',
  'import', 'package',
]);

const TYPES = new Set([
  'int', 'double', 'float', 'long', 'short', 'byte',
  'boolean', 'char', 'void', 'String',
]);

const MODIFIERS = new Set([
  'public', 'private', 'protected', 'static', 'final', 'abstract',
]);

export class Token {
  constructor(type, value, line, column) {
    this.type = type;
    this.value = value;
    this.line = line;
    this.column = column;
  }
}

export class Tokenizer {
  constructor(source) {
    this.source = source;
    this.pos = 0;
    this.line = 1;
    this.column = 1;
    this.tokens = [];
  }

  tokenize() {
    while (this.pos < this.source.length) {
      this.skipWhitespaceAndComments();
      if (this.pos >= this.source.length) break;

      const ch = this.source[this.pos];

      if (this.isDigit(ch)) {
        this.readNumber();
      } else if (ch === '"') {
        this.readString();
      } else if (ch === "'") {
        this.readChar();
      } else if (this.isAlpha(ch) || ch === '_') {
        this.readIdentifier();
      } else {
        this.readOperatorOrDelimiter();
      }
    }

    this.tokens.push(new Token(TokenType.EOF, null, this.line, this.column));
    return this.tokens;
  }

  skipWhitespaceAndComments() {
    while (this.pos < this.source.length) {
      const ch = this.source[this.pos];
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        this.advance();
      } else if (ch === '\n') {
        this.line++;
        this.column = 1;
        this.pos++;
      } else if (ch === '/' && this.pos + 1 < this.source.length) {
        if (this.source[this.pos + 1] === '/') {
          // Single-line comment
          while (this.pos < this.source.length && this.source[this.pos] !== '\n') {
            this.pos++;
          }
        } else if (this.source[this.pos + 1] === '*') {
          // Multi-line comment
          this.pos += 2;
          while (this.pos + 1 < this.source.length &&
            !(this.source[this.pos] === '*' && this.source[this.pos + 1] === '/')) {
            if (this.source[this.pos] === '\n') { this.line++; this.column = 1; }
            this.pos++;
          }
          this.pos += 2; // skip */
        } else {
          break;
        }
      } else {
        break;
      }
    }
  }

  advance() {
    this.pos++;
    this.column++;
  }

  peek(offset = 0) {
    return this.source[this.pos + offset] || '\0';
  }

  isDigit(ch) { return ch >= '0' && ch <= '9'; }
  isAlpha(ch) { return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_'; }
  isAlphaNumeric(ch) { return this.isAlpha(ch) || this.isDigit(ch); }

  readNumber() {
    const startLine = this.line, startCol = this.column;
    let num = '';
    let isDouble = false;

    while (this.pos < this.source.length && (this.isDigit(this.source[this.pos]) || this.source[this.pos] === '.')) {
      if (this.source[this.pos] === '.') {
        if (isDouble) break;
        isDouble = true;
      }
      num += this.source[this.pos];
      this.advance();
    }

    // Skip type suffixes like f, d, L
    if (this.pos < this.source.length && 'fFdDlL'.includes(this.source[this.pos])) {
      this.advance();
    }

    this.tokens.push(new Token(TokenType.NUMBER, isDouble ? parseFloat(num) : parseInt(num, 10), startLine, startCol));
  }

  readString() {
    const startLine = this.line, startCol = this.column;
    this.advance(); // skip opening "
    let str = '';

    while (this.pos < this.source.length && this.source[this.pos] !== '"') {
      if (this.source[this.pos] === '\\') {
        this.advance();
        const esc = this.source[this.pos];
        switch (esc) {
          case 'n': str += '\n'; break;
          case 't': str += '\t'; break;
          case '\\': str += '\\'; break;
          case '"': str += '"'; break;
          default: str += esc;
        }
      } else {
        str += this.source[this.pos];
      }
      if (this.source[this.pos] === '\n') { this.line++; this.column = 1; this.pos++; }
      else { this.advance(); }
    }

    this.advance(); // skip closing "
    this.tokens.push(new Token(TokenType.STRING, str, startLine, startCol));
  }

  readChar() {
    const startLine = this.line, startCol = this.column;
    this.advance(); // skip opening '
    let ch = this.source[this.pos];
    if (ch === '\\') {
      this.advance();
      const esc = this.source[this.pos];
      switch (esc) {
        case 'n': ch = '\n'; break;
        case 't': ch = '\t'; break;
        case '\\': ch = '\\'; break;
        case "'": ch = "'"; break;
        default: ch = esc;
      }
    }
    this.advance();
    this.advance(); // skip closing '
    this.tokens.push(new Token(TokenType.CHAR, ch, startLine, startCol));
  }

  readIdentifier() {
    const startLine = this.line, startCol = this.column;
    let id = '';

    while (this.pos < this.source.length && this.isAlphaNumeric(this.source[this.pos])) {
      id += this.source[this.pos];
      this.advance();
    }

    if (id === 'true' || id === 'false') {
      this.tokens.push(new Token(TokenType.BOOLEAN, id === 'true', startLine, startCol));
    } else if (id === 'null') {
      this.tokens.push(new Token(TokenType.NULL, null, startLine, startCol));
    } else if (TYPES.has(id)) {
      this.tokens.push(new Token(TokenType.TYPE, id, startLine, startCol));
    } else if (MODIFIERS.has(id)) {
      this.tokens.push(new Token(TokenType.MODIFIER, id, startLine, startCol));
    } else if (KEYWORDS.has(id)) {
      this.tokens.push(new Token(TokenType.KEYWORD, id, startLine, startCol));
    } else {
      this.tokens.push(new Token(TokenType.IDENTIFIER, id, startLine, startCol));
    }
  }

  readOperatorOrDelimiter() {
    const startLine = this.line, startCol = this.column;
    const ch = this.source[this.pos];
    const next = this.peek(1);

    // Two-character operators
    if (ch === '+' && next === '+') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.INCREMENT, '++', startLine, startCol)); return; }
    if (ch === '-' && next === '-') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.DECREMENT, '--', startLine, startCol)); return; }
    if (ch === '+' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.PLUS_ASSIGN, '+=', startLine, startCol)); return; }
    if (ch === '-' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.MINUS_ASSIGN, '-=', startLine, startCol)); return; }
    if (ch === '*' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.STAR_ASSIGN, '*=', startLine, startCol)); return; }
    if (ch === '/' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.SLASH_ASSIGN, '/=', startLine, startCol)); return; }
    if (ch === '=' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.EQUALS, '==', startLine, startCol)); return; }
    if (ch === '!' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.NOT_EQUALS, '!=', startLine, startCol)); return; }
    if (ch === '<' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.LESS_EQUAL, '<=', startLine, startCol)); return; }
    if (ch === '>' && next === '=') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.GREATER_EQUAL, '>=', startLine, startCol)); return; }
    if (ch === '&' && next === '&') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.AND, '&&', startLine, startCol)); return; }
    if (ch === '|' && next === '|') { this.advance(); this.advance(); this.tokens.push(new Token(TokenType.OR, '||', startLine, startCol)); return; }

    // Single-character
    this.advance();
    const map = {
      '+': TokenType.PLUS, '-': TokenType.MINUS, '*': TokenType.STAR,
      '/': TokenType.SLASH, '%': TokenType.PERCENT, '=': TokenType.ASSIGN,
      '<': TokenType.LESS, '>': TokenType.GREATER, '!': TokenType.NOT,
      '(': TokenType.LPAREN, ')': TokenType.RPAREN,
      '{': TokenType.LBRACE, '}': TokenType.RBRACE,
      '[': TokenType.LBRACKET, ']': TokenType.RBRACKET,
      ';': TokenType.SEMICOLON, ',': TokenType.COMMA, '.': TokenType.DOT,
    };

    const tokenType = map[ch];
    if (tokenType) {
      this.tokens.push(new Token(tokenType, ch, startLine, startCol));
    }
    // Skip unknown characters silently
  }
}
