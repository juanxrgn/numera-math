import type {
  Difficulty,
  MethodId,
  StrategyRecommendation,
} from '../types/math';
import { pickRandom, randomInt, randomUnit } from './proceduralGenerator';

type StrategyOp = StrategyRecommendation['operation'];

function gcd(x: number, y: number): number {
  let a = Math.abs(Math.round(x));
  let b = Math.abs(Math.round(y));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function roundClean(n: number): number {
  return Number(n.toFixed(4));
}

function formatSide(xCoeff: number, constant: number): string {
  const xPart =
    xCoeff === 1 ? 'x' : xCoeff === -1 ? '−x' : `${xCoeff}x`;
  if (constant === 0) return xPart;
  return constant > 0
    ? `${xPart} + ${constant}`
    : `${xPart} − ${Math.abs(constant)}`;
}

function mod9(n: number): number {
  const r = Math.round(n) % 9;
  return r < 0 ? r + 9 : r;
}

function isNearBase100Or1000(a: number, b: number): number | null {
  if (Math.abs(a - 1000) <= 28 && Math.abs(b - 1000) <= 28 && a !== 1000 && b !== 1000) {
    return 1000;
  }
  if (Math.abs(a - 100) <= 18 && Math.abs(b - 100) <= 18 && a !== 100 && b !== 100) {
    return 100;
  }
  return null;
}

export function detectBestStrategy(
  op: StrategyOp,
  a: number,
  b: number,
  c?: number,
  d?: number
): StrategyRecommendation {
  /* ------------------------------ SUMAS ------------------------------ */
  if (op === '+') {
    if (c !== undefined && d !== undefined) {
      const answer = a + b + c + d;
      return {
        problemText: `${a} + ${b} + ${c} + ${d}`,
        inputs: { a, b, c, d },
        operation: '+',
        bestMethodId: 'add-chain-grouping',
        candidateMethodIds: ['add-chain-grouping', 'add-left-to-right', 'add-compensation'],
        reason:
          'Con 4 sumandos, agrupar primero las parejas que forman múltiplos de 10 o 100 elimina los totales intermedios incómodos.',
        answer,
      };
    }

    const answer = a + b;
    const problemText = `${a} + ${b}`;
    const nearRound = (n: number) => {
      const m10 = n % 10;
      const m100 = n % 100;
      return m10 >= 7 || m100 >= 85;
    };
    if (nearRound(a) || nearRound(b)) {
      const target = nearRound(a) ? a : b;
      return {
        problemText,
        inputs: { a, b },
        operation: '+',
        bestMethodId: 'add-compensation',
        candidateMethodIds: ['add-compensation', 'add-left-to-right'],
        reason: `${target} está muy cerca de una decena o centena redonda: compensar evita las llevadas en un solo movimiento.`,
        answer,
      };
    }
    return {
      problemText,
      inputs: { a, b },
      operation: '+',
      bestMethodId: 'add-left-to-right',
      candidateMethodIds: ['add-left-to-right', 'add-compensation'],
      reason:
        'Ningún sumando está pegado a un múltiplo redondo, así que sumar de izquierda a derecha te da control instantáneo.',
      answer,
    };
  }

  /* ------------------------------ RESTAS ----------------------------- */
  if (op === '-') {
    const answer = a - b;
    const problemText = `${a} − ${b}`;
    const isPowerOf10 = a >= 100 && /^10+$/.test(String(a));
    const isCleanMultiple100 = a >= 100 && a % 100 === 0 && b < a && b % 100 !== 0;
    if (isPowerOf10 || isCleanMultiple100) {
      return {
        problemText,
        inputs: { a, b },
        operation: '-',
        bestMethodId: 'sub-vedic-9-10',
        candidateMethodIds: ['sub-vedic-9-10', 'sub-shopkeeper', 'sub-constant-diff'],
        reason: `Como el minuendo (${a}) termina en varios ceros, "todos de 9 y el último de 10" te dicta la respuesta de izquierda a derecha.`,
        answer,
      };
    }
    if (b % 10 >= 7 || b % 100 >= 85) {
      return {
        problemText,
        inputs: { a, b },
        operation: '-',
        bestMethodId: 'sub-constant-diff',
        candidateMethodIds: ['sub-constant-diff', 'sub-shopkeeper', 'sub-vedic-9-10'],
        reason: `El sustraendo (${b}) está pegado a un número redondo: al desplazar ambos lo mismo desaparecen las llevadas.`,
        answer,
      };
    }
    return {
      problemText,
      inputs: { a, b },
      operation: '-',
      bestMethodId: 'sub-shopkeeper',
      candidateMethodIds: ['sub-shopkeeper', 'sub-constant-diff', 'sub-vedic-9-10'],
      reason:
        'Saltar hacia adelante desde el sustraendo hasta el minuendo es la forma más segura y natural de restar sin préstamos.',
      answer,
    };
  }

  /* ------------------------- MULTIPLICACIÓN -------------------------- */
  if (op === '×') {
    const answer = a * b;
    const problemText = `${a} × ${b}`;

    // 1. Trachtenberg: ×11, ×12, ×9 (or ×5 with odd multi-digit number)
    const trachtMults = [11, 12, 9];
    if (
      (trachtMults.includes(b) && a >= 12) ||
      (trachtMults.includes(a) && b >= 12)
    ) {
      const m = trachtMults.includes(b) ? b : a;
      const other = m === b ? a : b;
      return {
        problemText,
        inputs: { a: other, b: m },
        operation: '×',
        bestMethodId: 'mul-trachtenberg',
        candidateMethodIds: ['mul-trachtenberg', 'mul-area-model', 'mul-vedic-crosswise'],
        reason: `Al multiplicar por ${m}, el sistema Trachtenberg te permite escribir la respuesta dígito a dígito mirando solo al vecino derecho.`,
        answer,
      };
    }

    // 2. Nikhilam near 100 or 1000 (skip exact symmetric pairs around 100 if diff-squares is cleaner? No, Nikhilam shines for 98×97, 104×107, 996×992!)
    const nearBase = isNearBase100Or1000(a, b);
    if (nearBase !== null) {
      return {
        problemText,
        inputs: { a, b },
        operation: '×',
        bestMethodId: 'mul-near-base',
        candidateMethodIds: ['mul-near-base', 'mul-diff-squares', 'mul-vedic-crosswise'],
        reason: `Ambos factores están pegados a la base ${nearBase}: Nikhilam resuelve el producto sumando en cruz sus desvíos.`,
        answer,
      };
    }

    // 3. Symmetric difference of squares
    const sum = a + b;
    const mid = sum / 2;
    const diff = Math.abs(a - b);
    if (a !== b && sum % 2 === 0 && diff <= 16 && mid % 10 === 0) {
      return {
        problemText,
        inputs: { a, b },
        operation: '×',
        bestMethodId: 'mul-diff-squares',
        candidateMethodIds: ['mul-diff-squares', 'mul-area-model', 'mul-vedic-crosswise'],
        reason: `${a} y ${b} son simétricos respecto a ${mid}: aplicar ${mid}² − ${diff / 2}² resuelve el producto al instante.`,
        answer,
      };
    }

    // 4. Trachtenberg ×5 when partner is odd >= 13
    if ((b === 5 && a >= 13 && a % 2 === 1) || (a === 5 && b >= 13 && b % 2 === 1)) {
      const other = b === 5 ? a : b;
      return {
        problemText,
        inputs: { a: other, b: 5 },
        operation: '×',
        bestMethodId: 'mul-trachtenberg',
        candidateMethodIds: ['mul-trachtenberg', 'mul-area-model'],
        reason:
          'Multiplicar un número impar por 5 con Trachtenberg usa la mitad del vecino derecho (+5 si es impar).',
        answer,
      };
    }

    // 5. Halving and doubling
    const evenAndFive =
      (a % 2 === 0 && b % 5 === 0) || (b % 2 === 0 && a % 5 === 0);
    const hasPowerOfTwoFactor =
      (a % 4 === 0 && b < 100) || (b % 4 === 0 && a < 100);
    if (evenAndFive || hasPowerOfTwoFactor) {
      return {
        problemText,
        inputs: { a, b },
        operation: '×',
        bestMethodId: 'mul-halving-doubling',
        candidateMethodIds: ['mul-halving-doubling', 'mul-area-model', 'mul-vedic-crosswise'],
        reason:
          'Combinar un factor par con un múltiplo de 5 (o de 4) hace que doblar y dividir a la mitad genere ceros de inmediato.',
        answer,
      };
    }

    // 6. Japanese lines for small digits
    const smallDigits = (n: number) =>
      String(Math.abs(n))
        .split('')
        .every((ch) => Number(ch) <= 4);
    if (a >= 11 && b >= 11 && a <= 44 && b <= 44 && smallDigits(a) && smallDigits(b)) {
      return {
        problemText,
        inputs: { a, b },
        operation: '×',
        bestMethodId: 'mul-japanese-lines',
        candidateMethodIds: ['mul-japanese-lines', 'mul-area-model', 'mul-vedic-crosswise'],
        reason:
          'Todas las cifras son pequeñas (≤ 4): contar las intersecciones de líneas o cruzar mentalmente es rapidísimo.',
        answer,
      };
    }

    return {
      problemText,
      inputs: { a, b },
      operation: '×',
      bestMethodId: 'mul-area-model',
      candidateMethodIds: ['mul-area-model', 'mul-vedic-crosswise', 'mul-halving-doubling'],
      reason:
        'El modelo de área descompone ambos factores por valor posicional para sumar productos limpios con ceros.',
      answer,
    };
  }

  /* ---------------------------- DIVISIÓN ----------------------------- */
  if (op === '÷') {
    const answer = b === 0 ? 0 : roundClean(a / b);
    const problemText = `${a} ÷ ${b}`;
    const scaleDivisors = [2, 4, 5, 8, 15, 20, 25, 50, 125, 250, 500];
    if (
      scaleDivisors.includes(b) ||
      (b % 5 === 0 && b % 10 !== 0) ||
      (gcd(a, b) > 2 && b >= 12)
    ) {
      return {
        problemText,
        inputs: { a, b },
        operation: '÷',
        bestMethodId: 'div-scaling',
        candidateMethodIds: ['div-scaling', 'div-chunking'],
        reason: `Con divisor ${b}, escalar proporcionalmente (o simplificar por MCD) transforma la división en un cálculo trivial.`,
        answer,
      };
    }
    return {
      problemText,
      inputs: { a, b },
      operation: '÷',
      bestMethodId: 'div-chunking',
      candidateMethodIds: ['div-chunking', 'div-scaling'],
      reason:
        'Fragmentar el dividendo en bloques amigables (100×, 20×, 10×, 5×) evita adivinar cifras largas.',
      answer,
    };
  }

  /* --------------------------- PORCENTAJES --------------------------- */
  if (op === '%') {
    if (c !== undefined) {
      const finalVal = Number((a * (1 + b / 100) * (1 + c / 100)).toFixed(2));
      const s1 = b >= 0 ? `+${b}%` : `−${Math.abs(b)}%`;
      const s2 = c >= 0 ? `+${c}%` : `−${Math.abs(c)}%`;
      return {
        problemText: `${a} (${s1}, luego ${s2})`,
        inputs: { a, b, c },
        operation: '%',
        bestMethodId: 'pct-compound-change',
        candidateMethodIds: ['pct-compound-change', 'pct-flip-chunks'],
        reason:
          'Dos cambios porcentuales consecutivos actúan sobre bases distintas: hay que encadenar los factores, no sumarlos.',
        answer: finalVal,
      };
    }

    const answer = roundClean((a * b) / 100);
    const flipFriendly =
      [10, 20, 25, 50, 75, 100, 150, 200, 250, 300, 500].includes(b) &&
      ![10, 20, 25, 50, 75, 100].includes(a);
    return {
      problemText: `${a}% de ${b}`,
      inputs: { a, b },
      operation: '%',
      bestMethodId: 'pct-flip-chunks',
      candidateMethodIds: ['pct-flip-chunks', 'pct-compound-change'],
      reason: flipFriendly
        ? `¡Dale la vuelta! ${a}% de ${b} equivale a ${b}% de ${a}, mucho más directo.`
        : `Descomponer ${a}% en bloques clave (50%, 25%, 10%, 5% y 1%) lo resuelve con exactitud total.`,
      answer,
    };
  }

  /* ----------------------- CUADRADOS / RAÍCES ------------------------ */
  if (op === '²') {
    const isSqrt = b === 1;
    const answer = isSqrt
      ? Number.isInteger(Math.sqrt(a))
        ? Math.sqrt(a)
        : Number(Math.sqrt(a).toFixed(2))
      : a * a;
    return {
      problemText: isSqrt ? `√${a}` : `${a}²`,
      inputs: { a, b },
      operation: '²',
      bestMethodId: 'adv-squares-roots',
      candidateMethodIds: ['adv-squares-roots', 'adv-cube-root'],
      reason: isSqrt
        ? 'Identifica el mayor cuadrado interior y reparte el resto entre el doble de la base.'
        : 'Usa el atajo de terminados en 5 o la identidad geométrica (b ± d)² = b² ± 2bd + d².',
      answer,
    };
  }

  if (op === '∛') {
    const raw = Math.cbrt(a);
    const rounded = Math.round(raw);
    const answer = rounded ** 3 === a ? rounded : Number(raw.toFixed(2));
    return {
      problemText: `∛${a}`,
      inputs: { a, b: 0 },
      operation: '∛',
      bestMethodId: 'adv-cube-root',
      candidateMethodIds: ['adv-cube-root', 'adv-squares-roots'],
      reason:
        'Separa los miles para hallar las decenas y traduce la última cifra con la regla espejo 2↔8 y 3↔7.',
      answer,
    };
  }

  /* --------------------------- FRACCIONES ---------------------------- */
  if (op === 'frac') {
    const cVal = c ?? 1;
    const dVal = Math.max(1, d ?? 2);
    const denA = Math.max(1, b);
    const answer = Number((a / denA + cVal / dVal).toFixed(2));
    return {
      problemText: `${a}/${denA} + ${cVal}/${dVal}`,
      inputs: { a, b: denA, c: cVal, d: dVal },
      operation: 'frac',
      bestMethodId: 'frac-visual-butterfly',
      candidateMethodIds: ['frac-visual-butterfly', 'div-scaling'],
      reason:
        'El método mariposa multiplica en cruz las alas, suma arriba y multiplica los denominadores sin buscar el m.c.m.',
      answer,
    };
  }

  /* --------------------------- ECUACIONES ---------------------------- */
  if (op === 'eq') {
    const cVal = c ?? 0;
    const dVal = d ?? 0;
    const answer = a === cVal ? 0 : Number(((dVal - b) / (a - cVal)).toFixed(2));
    return {
      problemText: `${formatSide(a, b)} = ${formatSide(cVal, dVal)}`,
      inputs: { a, b, c: cVal, d: dVal },
      operation: 'eq',
      bestMethodId: 'alg-balance-equations',
      candidateMethodIds: ['alg-balance-equations', 'alg-gauss-series'],
      reason:
        'Trata la ecuación como una balanza física: retira primero las x del lado menor, luego la constante y divide.',
      answer,
    };
  }

  /* ----------------------------- SERIES ------------------------------ */
  if (op === 'series') {
    const n = Math.max(2, c ?? 20);
    const last = a + (n - 1) * b;
    const answer = (n * (a + last)) / 2;
    return {
      problemText: `${a} + ${a + b} + … + ${last} (${n} tér.)`,
      inputs: { a, b, c: n },
      operation: 'series',
      bestMethodId: 'alg-gauss-series',
      candidateMethodIds: ['alg-gauss-series', 'add-chain-grouping'],
      reason:
        'En una progresión aritmética todas las parejas de extremos suman igual: aplica n·(a₁ + aₙ)/2.',
      answer,
    };
  }

  /* -------------------------- CALENDARIO ----------------------------- */
  if (op === 'date') {
    const year = c ?? 2000;
    const weekday = new Date(Date.UTC(year, b - 1, a)).getUTCDay();
    return {
      problemText: `¿Qué día fue el ${a}/${b}/${year}?`,
      inputs: { a, b, c: year },
      operation: 'date',
      bestMethodId: 'adv-doomsday-calendar',
      candidateMethodIds: ['adv-doomsday-calendar', 'div-casting-nines'],
      reason:
        'El algoritmo Doomsday de Conway reduce 400 años de calendario a 4 sumas rápidas en módulo 7.',
      answer: weekday,
    };
  }

  /* --------------------------- MODULAR 9 ----------------------------- */
  if (op === 'mod') {
    const answer = mod9(a * b);
    return {
      problemText: `(${a} × ${b}) mod 9`,
      inputs: { a, b },
      operation: 'mod',
      bestMethodId: 'div-casting-nines',
      candidateMethodIds: ['div-casting-nines', 'div-chunking'],
      reason:
        'La prueba del 9 reduce ambos factores a su raíz digital mod 9 (tachando múltiplos de 9) para validar en segundos.',
      answer,
    };
  }

  /* --------------------------- PROBABILIDAD -------------------------- */
  if (op === 'prob') {
    const cVal = c ?? 90;
    const pop = 1000;
    const sick = Math.round(pop * (a / 100));
    const healthy = pop - sick;
    const tp = Math.round(sick * (b / 100));
    const fp = healthy - Math.round(healthy * (cVal / 100));
    const answer = Number(((tp / Math.max(1, tp + fp)) * 100).toFixed(1));
    return {
      problemText: `Bayes: Prev ${a}% · Sens ${b}% · Esp ${cVal}%`,
      inputs: { a, b, c: cVal },
      operation: 'prob',
      bestMethodId: 'prob-bayes-visual',
      candidateMethodIds: ['prob-bayes-visual', 'prob-expected-value', 'stat-distributions'],
      reason:
        'Convertir porcentajes en frecuencias naturales sobre 1000 personas evita la falacia de la tasa base.',
      answer,
    };
  }

  /* ----------------------------- CÁLCULO ----------------------------- */
  if (op === 'calc') {
    const x0 = c ?? 2;
    const slope = 2 * a * x0 + b;
    return {
      problemText: `f'(${x0}) para ${a}x² + ${b}x`,
      inputs: { a, b, c: x0 },
      operation: 'calc',
      bestMethodId: 'calc-derivative-slope',
      candidateMethodIds: ['calc-derivative-slope', 'calc-integral-area'],
      reason:
        "La regla de la potencia baja el exponente al instante: f'(x) = 2ax + b.",
      answer: slope,
    };
  }

  /* ---------------------------- GEOMETRÍA ---------------------------- */
  if (op === 'geo') {
    const vx = c ?? 0;
    const vy = d ?? 0;
    const dot = a * vx + b * vy;
    return {
      problemText: `(${a}, ${b}) · (${vx}, ${vy})`,
      inputs: { a, b, c: vx, d: vy },
      operation: 'geo',
      bestMethodId: 'geo-pythagoras-vectors',
      candidateMethodIds: ['geo-pythagoras-vectors', 'calc-matrices-2d'],
      reason:
        'El producto escalar a·c + b·d revela de inmediato si dos vectores son agudos, rectos (0) u obtusos.',
      answer: dot,
    };
  }

  /* ---------------------------- MATRICES ----------------------------- */
  if (op === 'matrix') {
    const cVal = c ?? 0;
    const dVal = d ?? 1;
    const det = a * dVal - b * cVal;
    return {
      problemText: `det([[${a}, ${b}], [${cVal}, ${dVal}]])`,
      inputs: { a, b, c: cVal, d: dVal },
      operation: 'matrix',
      bestMethodId: 'calc-matrices-2d',
      candidateMethodIds: ['calc-matrices-2d', 'geo-pythagoras-vectors'],
      reason:
        'El determinante a·d − b·c mide el factor de escala del área y si la transformación voltea el plano.',
      answer: det,
    };
  }

  /* -------------------------- TRIGONOMETRÍA -------------------------- */
  if (op === 'trig') {
    const deg = ((a % 360) + 360) % 360;
    const sinVal = Number(Math.sin((deg * Math.PI) / 180).toFixed(2));
    return {
      problemText: `sen(${deg}°)`,
      inputs: { a: deg, b: 0 },
      operation: 'trig',
      bestMethodId: 'applied-trigonometry',
      candidateMethodIds: ['applied-trigonometry', 'geo-pythagoras-vectors'],
      reason:
        'En el círculo unitario, el coseno es la proyección horizontal (x) y el seno es la altura vertical (y).',
      answer: sinVal,
    };
  }

  /* --------------------------- LOG / FERMI --------------------------- */
  const isLog = b === 1;
  const answer = isLog
    ? Number(Math.log10(Math.max(1, a)).toFixed(2))
    : Math.pow(2, Math.min(40, Math.max(0, Math.round(a))));
  return {
    problemText: isLog ? `log₁₀(${a})` : `2^${a}`,
    inputs: { a, b },
    operation: 'log',
    bestMethodId: 'adv-fermi-log',
    candidateMethodIds: ['adv-fermi-log', 'adv-squares-roots'],
    reason: isLog
      ? 'Separa el orden de magnitud y usa las mantisas clave (log2=0,30 · log3=0,48 · log5=0,70).'
      : 'Agrupa en bloques de 10 usando la regla de Fermi 2¹⁰ ≈ 10³.',
    answer,
  };
}

type RngFn = () => number;

function rInt(rng: RngFn, min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function rPick<T>(rng: RngFn, items: readonly T[]): T {
  return items[rInt(rng, 0, items.length - 1)];
}

type StrategyFamily =
  | 'compensation'
  | 'left-to-right'
  | 'chain-pairs'
  | 'vedic-9-10'
  | 'constant-diff'
  | 'shopkeeper'
  | 'near-base'
  | 'trachtenberg'
  | 'diff-squares'
  | 'halving-doubling'
  | 'japanese-lines'
  | 'div-scaling'
  | 'div-chunking'
  | 'casting-nines'
  | 'frac-butterfly'
  | 'pct-flip'
  | 'cube-root'
  | 'gauss-series'
  | 'balance-eq';

const FAMILIES_BY_DIFFICULTY: Record<Difficulty, StrategyFamily[]> = {
  1: [
    'compensation',
    'left-to-right',
    'chain-pairs',
    'vedic-9-10',
    'constant-diff',
    'shopkeeper',
    'trachtenberg',
    'div-scaling',
    'pct-flip',
    'gauss-series',
  ],
  2: [
    'compensation',
    'chain-pairs',
    'vedic-9-10',
    'constant-diff',
    'near-base',
    'trachtenberg',
    'diff-squares',
    'halving-doubling',
    'japanese-lines',
    'div-scaling',
    'frac-butterfly',
    'pct-flip',
    'gauss-series',
    'balance-eq',
  ],
  3: [
    'compensation',
    'chain-pairs',
    'vedic-9-10',
    'constant-diff',
    'near-base',
    'trachtenberg',
    'diff-squares',
    'halving-doubling',
    'div-scaling',
    'div-chunking',
    'casting-nines',
    'frac-butterfly',
    'pct-flip',
    'cube-root',
    'gauss-series',
    'balance-eq',
  ],
  4: [
    'compensation',
    'chain-pairs',
    'vedic-9-10',
    'constant-diff',
    'near-base',
    'trachtenberg',
    'diff-squares',
    'halving-doubling',
    'div-scaling',
    'div-chunking',
    'casting-nines',
    'frac-butterfly',
    'pct-flip',
    'cube-root',
    'gauss-series',
    'balance-eq',
  ],
  5: [
    'compensation',
    'chain-pairs',
    'vedic-9-10',
    'near-base',
    'trachtenberg',
    'diff-squares',
    'halving-doubling',
    'div-scaling',
    'casting-nines',
    'frac-butterfly',
    'pct-flip',
    'cube-root',
    'gauss-series',
    'balance-eq',
  ],
};

function buildFromFamily(
  family: StrategyFamily,
  difficulty: Difficulty,
  rng: RngFn
): StrategyRecommendation {
  switch (family) {
    case 'compensation': {
      const scale = difficulty <= 2 ? 10 : difficulty <= 4 ? 100 : 1000;
      const base = rInt(rng, 2, 9) * scale;
      const off = rInt(rng, 1, scale === 10 ? 3 : scale === 100 ? 9 : 25);
      const a = base - off;
      const b = rInt(rng, scale === 10 ? 15 : Math.floor(scale * 0.4), scale * 6);
      return rng() > 0.5
        ? detectBestStrategy('+', a, b)
        : detectBestStrategy('+', b, a);
    }

    case 'left-to-right': {
      const d1 = rInt(rng, 1, 5);
      const d2 = rInt(rng, 1, 5);
      const a = rInt(rng, 2, 7) * (difficulty <= 2 ? 10 : 100) + d1;
      const b = rInt(rng, 1, 5) * (difficulty <= 2 ? 10 : 100) + d2;
      return detectBestStrategy('+', a, b);
    }

    case 'chain-pairs': {
      const t1 = difficulty <= 2 ? rPick(rng, [10, 20, 40, 50]) : 100;
      const t2 = difficulty <= 2 ? rPick(rng, [20, 30, 50]) : 100;
      const x1 = rInt(rng, 2, Math.max(3, t1 - 2));
      const y1 = rInt(rng, 2, Math.max(3, t2 - 2));
      const arr = [x1, t1 - x1, y1, t2 - y1];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = rInt(rng, 0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return detectBestStrategy('+', arr[0], arr[1], arr[2], arr[3]);
    }

    case 'vedic-9-10': {
      const a =
        difficulty <= 1
          ? 100
          : difficulty === 2
          ? rPick(rng, [200, 500, 1000])
          : difficulty <= 4
          ? rPick(rng, [1000, 3000, 5000])
          : 10000;
      const b = rInt(rng, Math.floor(a * 0.12), a - 12);
      return detectBestStrategy('-', a, b);
    }

    case 'constant-diff': {
      const scale = difficulty <= 2 ? 10 : 100;
      const base = rInt(rng, 3, 9) * scale;
      const b = base - rInt(rng, 1, scale === 10 ? 3 : 8);
      const a = rInt(rng, b + scale, b + scale * 6);
      return detectBestStrategy('-', a, b);
    }

    case 'shopkeeper': {
      const a = difficulty <= 2 ? rInt(rng, 60, 150) : rInt(rng, 300, 950);
      let b = rInt(rng, Math.floor(a * 0.25), a - 15);
      if (b % 10 >= 7) b -= 3;
      return detectBestStrategy('-', a, b);
    }

    case 'near-base': {
      const base = difficulty >= 5 ? 1000 : 100;
      const maxD = base === 1000 ? 18 : 12;
      const dA = (rng() > 0.45 ? -1 : 1) * rInt(rng, 1, maxD);
      const dB = (rng() > 0.45 ? -1 : 1) * rInt(rng, 1, maxD);
      return detectBestStrategy('×', base + dA, base + dB);
    }

    case 'trachtenberg': {
      const mult = rPick(rng, difficulty <= 2 ? [11, 12] : [11, 12, 9]);
      const a =
        difficulty <= 2
          ? rInt(rng, 23, 189)
          : difficulty <= 4
          ? rInt(rng, 124, 987)
          : rInt(rng, 1234, 4899);
      return rng() > 0.5
        ? detectBestStrategy('×', a, mult)
        : detectBestStrategy('×', mult, a);
    }

    case 'diff-squares': {
      const mid = rPick(
        rng,
        difficulty <= 2 ? [20, 30, 40] : difficulty <= 4 ? [40, 50, 60, 70] : [120, 150, 200]
      );
      const d = rInt(rng, 1, 6);
      return detectBestStrategy('×', mid - d, mid + d);
    }

    case 'halving-doubling': {
      const even = rPick(rng, difficulty <= 2 ? [8, 12, 14, 16] : [16, 18, 24, 28, 32]);
      const five = rPick(rng, difficulty <= 2 ? [15, 25, 35] : [25, 35, 45, 75]);
      return detectBestStrategy('×', even, five);
    }

    case 'japanese-lines': {
      const makeSmall = () => rInt(rng, 1, 3) * 10 + rInt(rng, 1, 4);
      return detectBestStrategy('×', makeSmall(), makeSmall());
    }

    case 'div-scaling': {
      const div = rPick(rng, difficulty <= 2 ? [5, 25] : [5, 25, 125]);
      const a = div * rInt(rng, 5, 42);
      return detectBestStrategy('÷', a, div);
    }

    case 'div-chunking': {
      const b = rPick(rng, [7, 11, 13, 17, 19]);
      const q = rInt(rng, 12, 48);
      return detectBestStrategy('÷', q * b, b);
    }

    case 'casting-nines': {
      const a = rInt(rng, 120, 999);
      const b = rInt(rng, 19, 289);
      return detectBestStrategy('mod', a, b);
    }

    case 'frac-butterfly': {
      const b = rInt(rng, 2, 9);
      let d = rInt(rng, 2, 9);
      if (d === b) d = (d % 8) + 2;
      const a = rInt(rng, 1, Math.max(2, b - 1));
      const c = rInt(rng, 1, Math.max(2, d - 1));
      return detectBestStrategy('frac', a, b, c, d);
    }

    case 'pct-flip': {
      const base = rPick(rng, [25, 50, 100, 200, 250, 500]);
      const pct = rInt(rng, 7, 48);
      return detectBestStrategy('%', pct, base);
    }

    case 'cube-root': {
      const root = rInt(rng, difficulty <= 3 ? 12 : 35, difficulty <= 3 ? 49 : 92);
      return detectBestStrategy('∛', root ** 3, 0);
    }

    case 'gauss-series': {
      const a = difficulty <= 2 ? 1 : rInt(rng, 1, 8);
      const b = difficulty <= 2 ? 1 : rInt(rng, 1, 4);
      const c =
        difficulty <= 2
          ? rPick(rng, [10, 20, 30, 50, 100])
          : rInt(rng, 12, 40);
      return detectBestStrategy('series', a, b, c);
    }

    case 'balance-eq': {
      const x = rInt(rng, 2, 12);
      const c = rInt(rng, 1, 5);
      const a = c + rInt(rng, 2, 5);
      const b = rInt(rng, 1, 18);
      const d = (a - c) * x + b;
      return detectBestStrategy('eq', a, b, c, d);
    }
  }
}

/**
 * 100% procedural e infinito: genera un reto estratégico nuevo cada vez.
 */
export function generateStrategyChallenge(
  difficulty?: Difficulty
): StrategyRecommendation {
  const diff: Difficulty = difficulty ?? (randomInt(1, 5) as Difficulty);
  const families = FAMILIES_BY_DIFFICULTY[diff];
  const family = pickRandom(families);
  return buildFromFamily(family, diff, randomUnit);
}

function hashDateKey(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Determinista por fecha usando PRNG con semilla.
 */
export function getDailyChallenge(dateKey?: string): StrategyRecommendation {
  const key = dateKey ?? new Date().toISOString().slice(0, 10);
  const rng = createSeededRng(hashDateKey(key));
  const diff: Difficulty = (rInt(rng, 2, 4) as Difficulty);
  const families = FAMILIES_BY_DIFFICULTY[diff];
  const family = rPick(rng, families);
  return buildFromFamily(family, diff, rng);
}

export type { MethodId };
