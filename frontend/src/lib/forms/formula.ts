// Calculated-field formulas: numbers, dotted field references, + - * /,
// parentheses, and min / max / round. Parsed into a small tree and
// evaluated by walking it, so no formula text is ever run as code (and
// Cloudflare Workers, which block eval and new Function, can recalculate).

export class FormulaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FormulaError';
  }
}

export type FormulaNode =
  | { kind: 'number'; value: number }
  | { kind: 'ref'; ref: string }
  | { kind: 'negate'; operand: FormulaNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/'; left: FormulaNode; right: FormulaNode }
  | { kind: 'call'; fn: 'min' | 'max' | 'round'; args: FormulaNode[] };

type Token =
  | { type: 'number'; value: number; pos: number; text: string }
  | { type: 'name'; value: string; pos: number; text: string }
  | { type: 'punct'; value: string; pos: number; text: string };

const NUMBER = /\d+(?:\.\d+)?|\.\d+/y;
// A bare name is only valid as a function; references have at least two parts.
const NAME = /[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/y;
const FUNCTIONS = new Set(['min', 'max', 'round']);
const MAX_ROUND_DIGITS = 10;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  while (pos < source.length) {
    const ch = source[pos];
    if (/\s/.test(ch)) {
      pos++;
      continue;
    }
    if ('+-*/(),'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, pos, text: ch });
      pos++;
      continue;
    }
    NUMBER.lastIndex = pos;
    const number = NUMBER.exec(source);
    if (number) {
      tokens.push({ type: 'number', value: Number(number[0]), pos, text: number[0] });
      pos += number[0].length;
      continue;
    }
    NAME.lastIndex = pos;
    const name = NAME.exec(source);
    if (name) {
      tokens.push({ type: 'name', value: name[0], pos, text: name[0] });
      pos += name[0].length;
      continue;
    }
    throw new FormulaError(`Unexpected character "${ch}" at ${pos}`);
  }
  return tokens;
}

export function parseFormula(source: string): FormulaNode {
  const tokens = tokenize(source);
  if (tokens.length === 0) throw new FormulaError('Formula is empty');
  let i = 0;

  const peek = () => tokens[i];
  const isPunct = (value: string) => peek()?.type === 'punct' && peek()!.value === value;
  const next = () => {
    const token = tokens[i++];
    if (!token) throw new FormulaError('Unexpected end of formula');
    return token;
  };
  const expect = (value: string) => {
    if (!isPunct(value)) throw new FormulaError(`Expected "${value}"`);
    i++;
  };

  // sum := product (('+' | '-') product)*
  function sum(): FormulaNode {
    let node = product();
    while (isPunct('+') || isPunct('-')) {
      const op = next().value as '+' | '-';
      node = { kind: 'binary', op, left: node, right: product() };
    }
    return node;
  }

  // product := unary (('*' | '/') unary)*
  function product(): FormulaNode {
    let node = unary();
    while (isPunct('*') || isPunct('/')) {
      const op = next().value as '*' | '/';
      node = { kind: 'binary', op, left: node, right: unary() };
    }
    return node;
  }

  // unary := ('-' | '+') unary | primary
  function unary(): FormulaNode {
    if (isPunct('-')) {
      i++;
      return { kind: 'negate', operand: unary() };
    }
    if (isPunct('+')) {
      i++;
      return unary();
    }
    return primary();
  }

  function primary(): FormulaNode {
    const token = next();
    if (token.type === 'number') return { kind: 'number', value: token.value };
    if (token.type === 'punct' && token.value === '(') {
      const node = sum();
      expect(')');
      return node;
    }
    if (token.type === 'name') {
      if (token.value.includes('.')) return { kind: 'ref', ref: token.value };
      if (!isPunct('(')) throw new FormulaError(`Unknown name "${token.value}"`);
      if (!FUNCTIONS.has(token.value)) throw new FormulaError(`Unknown function "${token.value}"`);
      return call(token.value as 'min' | 'max' | 'round');
    }
    throw new FormulaError(`Unexpected "${token.text}" at ${token.pos}`);
  }

  function call(fn: 'min' | 'max' | 'round'): FormulaNode {
    expect('(');
    const args: FormulaNode[] = [];
    if (!isPunct(')')) {
      args.push(sum());
      while (isPunct(',')) {
        i++;
        args.push(sum());
      }
    }
    expect(')');

    if (fn !== 'round' && args.length === 0) throw new FormulaError(`${fn} needs at least one argument`);
    if (fn === 'round') {
      if (args.length < 1 || args.length > 2) throw new FormulaError('round takes one or two arguments');
      const digits = args[1];
      if (
        digits &&
        (digits.kind !== 'number' || !Number.isInteger(digits.value) || digits.value > MAX_ROUND_DIGITS)
      ) {
        throw new FormulaError(`round digits must be a whole number from 0 to ${MAX_ROUND_DIGITS}`);
      }
    }
    return { kind: 'call', fn, args };
  }

  const tree = sum();
  const extra = peek();
  if (extra) throw new FormulaError(`Unexpected "${extra.text}" at ${extra.pos}`);
  return tree;
}

// The field references a formula reads, each once, in the order they appear.
export function formulaRefs(node: FormulaNode): string[] {
  const refs = new Set<string>();
  const walk = (n: FormulaNode): void => {
    if (n.kind === 'ref') refs.add(n.ref);
    else if (n.kind === 'negate') walk(n.operand);
    else if (n.kind === 'binary') {
      walk(n.left);
      walk(n.right);
    } else if (n.kind === 'call') n.args.forEach(walk);
  };
  walk(node);
  return [...refs];
}

// Null while any reference has no number, or when the result is not finite
// (division by zero).
export function evaluateFormula(node: FormulaNode, lookup: (ref: string) => number | null): number | null {
  const value = evaluate(node, lookup);
  return value !== null && Number.isFinite(value) ? value : null;
}

function evaluate(node: FormulaNode, lookup: (ref: string) => number | null): number | null {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'ref':
      return lookup(node.ref);
    case 'negate': {
      const value = evaluate(node.operand, lookup);
      return value === null ? null : -value;
    }
    case 'binary': {
      const left = evaluate(node.left, lookup);
      const right = evaluate(node.right, lookup);
      if (left === null || right === null) return null;
      if (node.op === '+') return left + right;
      if (node.op === '-') return left - right;
      if (node.op === '*') return left * right;
      return left / right;
    }
    case 'call': {
      const args = node.args.map(arg => evaluate(arg, lookup));
      if (args.some(arg => arg === null)) return null;
      const values = args as number[];
      if (node.fn === 'min') return Math.min(...values);
      if (node.fn === 'max') return Math.max(...values);
      const factor = 10 ** (values[1] ?? 0);
      return Math.round(values[0] * factor) / factor;
    }
  }
}
