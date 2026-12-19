/**
 * Kleiner Rechenausdrucks-Parser ohne eval. Unterstützt Zahlen, die Variable x (oder z), Parameter a, b, c,
 * die Konstanten pi, e und i, die Operatoren + - * / ^, Klammern, Betragsstriche sind als abs(...) zu schreiben.
 * Das Ergebnis ist ein Syntaxbaum, der mit `evaluate` (reell) oder in der komplexen Variante ausgewertet wird.
 */

export type Node =
  | { type: 'number'; value: number }
  | { type: 'name'; name: string }
  | { type: 'unary'; op: '-' | '+'; arg: Node }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: Node; right: Node }
  | { type: 'call'; name: string; arg: Node };

export class ParseError extends Error {}

/** Zusätzliche Funktionsnamen, die nur die komplexe Auswertung kennt (re, im, conj, arg). */
const EXTRA_CALLS = ['re', 'im', 'conj', 'arg'];

const TOKEN = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-zπ_][A-Za-z0-9_]*)|(.))/gy;

type Token =
  { kind: 'num'; value: number } | { kind: 'id'; name: string } | { kind: 'op'; op: string };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  const text = source
    .replace(/,/g, '.')
    .replace(/·/g, '*')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  let match: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length && (match = TOKEN.exec(text)) !== null) {
    if (match[1] !== undefined) tokens.push({ kind: 'num', value: Number(match[1]) });
    else if (match[2] !== undefined)
      tokens.push({ kind: 'id', name: match[2] === 'π' ? 'pi' : match[2] });
    else if (match[3] !== undefined) {
      if (match[3].trim() === '') continue;
      if (!'+-*/^()'.includes(match[3])) throw new ParseError(`Unerwartetes Zeichen „${match[3]}“`);
      tokens.push({ kind: 'op', op: match[3] });
    }
  }
  return tokens;
}

/** Bindet so stark wie die Multiplikation, unär minus aber schwächer als die Potenz: -x^2 = -(x^2). */
export function parse(source: string): Node {
  const tokens = tokenize(source);
  let position = 0;
  const peek = () => tokens[position];
  const takeOp = (op: string): boolean => {
    const token = peek();
    if (token?.kind === 'op' && token.op === op) {
      position += 1;
      return true;
    }
    return false;
  };

  function expression(): Node {
    let left = term();
    for (;;) {
      if (takeOp('+')) left = { type: 'binary', op: '+', left, right: term() };
      else if (takeOp('-')) left = { type: 'binary', op: '-', left, right: term() };
      else return left;
    }
  }

  const startsOperand = (): boolean => {
    const token = peek();
    return (
      token?.kind === 'num' || token?.kind === 'id' || (token?.kind === 'op' && token.op === '(')
    );
  };

  function term(): Node {
    let left = unary();
    for (;;) {
      if (takeOp('*')) left = { type: 'binary', op: '*', left, right: unary() };
      else if (takeOp('/')) left = { type: 'binary', op: '/', left, right: unary() };
      else if (startsOperand()) left = { type: 'binary', op: '*', left, right: power() };
      else return left;
    }
  }

  function unary(): Node {
    if (takeOp('-')) return { type: 'unary', op: '-', arg: unary() };
    if (takeOp('+')) return unary();
    return power();
  }

  function power(): Node {
    const base = atom();
    if (takeOp('^')) {
      const exponent = unary();
      return { type: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function atom(): Node {
    const token = peek();
    if (!token) throw new ParseError('Der Ausdruck ist unvollständig');
    if (token.kind === 'num') {
      position += 1;
      return { type: 'number', value: token.value };
    }
    if (token.kind === 'id') {
      position += 1;
      if (
        (Object.hasOwn(FUNCTIONS, token.name) || EXTRA_CALLS.includes(token.name)) &&
        takeOp('(')
      ) {
        const arg = expression();
        if (!takeOp(')')) throw new ParseError('Es fehlt eine schließende Klammer');
        return { type: 'call', name: token.name, arg };
      }
      return { type: 'name', name: token.name };
    }
    if (takeOp('(')) {
      const inner = expression();
      if (!takeOp(')')) throw new ParseError('Es fehlt eine schließende Klammer');
      return inner;
    }
    throw new ParseError(`Unerwartetes Zeichen „${token.op}“`);
  }

  if (tokens.length === 0) throw new ParseError('Der Ausdruck ist leer');
  const result = expression();
  if (position < tokens.length) {
    const token = tokens[position];
    throw new ParseError(`Unerwartetes Zeichen „${token?.kind === 'op' ? token.op : '?'}“`);
  }
  return result;
}

export type Variables = Readonly<Record<string, number>>;

const FUNCTIONS: Record<string, (value: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
  sign: Math.sign,
};

export const FUNCTION_NAMES = Object.keys(FUNCTIONS);
const CONSTANTS: Variables = { pi: Math.PI, e: Math.E };

/** Prüft, dass alle Namen bekannt sind, und wirft sonst einen ParseError. */
export function check(
  node: Node,
  variables: readonly string[],
  extraFunctions: readonly string[] = [],
): void {
  switch (node.type) {
    case 'number':
      return;
    case 'name':
      if (!variables.includes(node.name) && !Object.hasOwn(CONSTANTS, node.name)) {
        throw new ParseError(`Unbekannter Name „${node.name}“`);
      }
      return;
    case 'unary':
      check(node.arg, variables, extraFunctions);
      return;
    case 'binary':
      check(node.left, variables, extraFunctions);
      check(node.right, variables, extraFunctions);
      return;
    case 'call':
      if (!Object.hasOwn(FUNCTIONS, node.name) && !extraFunctions.includes(node.name)) {
        throw new ParseError(`Unbekannte Funktion „${node.name}“`);
      }
      check(node.arg, variables, extraFunctions);
  }
}

export function evaluate(node: Node, variables: Variables): number {
  switch (node.type) {
    case 'number':
      return node.value;
    case 'name':
      if (Object.hasOwn(variables, node.name)) return variables[node.name] ?? NaN;
      return Object.hasOwn(CONSTANTS, node.name) ? (CONSTANTS[node.name] ?? NaN) : NaN;
    case 'unary':
      return -evaluate(node.arg, variables);
    case 'binary': {
      const left = evaluate(node.left, variables);
      const right = evaluate(node.right, variables);
      switch (node.op) {
        case '+':
          return left + right;
        case '-':
          return left - right;
        case '*':
          return left * right;
        case '/':
          return left / right;
        case '^':
          return left ** right;
      }
    }
    case 'call':
      const fn = Object.hasOwn(FUNCTIONS, node.name) ? FUNCTIONS[node.name] : undefined;
      return fn ? fn(evaluate(node.arg, variables)) : NaN;
  }
}

/** Übersetzt Text in eine Funktion f(x) mit optionalen Parametern. Wirft ParseError bei Fehlern. */
export function compile(
  source: string,
  parameters: Variables = {},
  variable = 'x',
): (x: number) => number {
  const tree = parse(source);
  check(tree, [variable, ...Object.keys(parameters)]);
  return (x) => evaluate(tree, { ...parameters, [variable]: x });
}
