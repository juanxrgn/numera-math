import type {
  CompareDuelRound,
  Difficulty,
  EstimationRound,
  GeneratedDrillProblem,
  MatchPairItem,
  MethodId,
} from '../types/math';
import {
  eloToDifficulty,
  generateInfiniteProblem,
  pickRandom,
  randomInt,
  randomUnit,
  shuffleArray,
} from './proceduralGenerator';

let gameSeq = 0;

function makeId(prefix: string): string {
  gameSeq++;
  const nonce = Math.floor(randomUnit() * 1e6).toString(36);
  return `${prefix}-${gameSeq}-${nonce}`;
}

function formatEs(n: number, maxFrac = 2): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxFrac }).format(n);
}

/* ============================================================================
 * 1. Flash Mental (adaptativo por Elo, compatible con modo voz)
 * ========================================================================== */
const FLASH_VOICE_METHODS: MethodId[] = [
  'add-left-to-right',
  'add-compensation',
  'add-chain-grouping',
  'sub-shopkeeper',
  'sub-constant-diff',
  'sub-vedic-9-10',
  'mul-halving-doubling',
  'mul-diff-squares',
  'mul-near-base',
  'mul-trachtenberg',
  'div-chunking',
  'div-scaling',
  'pct-flip-chunks',
  'adv-squares-roots',
  'adv-cube-root',
];

const FLASH_ALL_MENTAL_METHODS: MethodId[] = [
  ...FLASH_VOICE_METHODS,
  'mul-area-model',
  'mul-vedic-crosswise',
  'div-casting-nines',
  'alg-gauss-series',
  'alg-balance-equations',
  'pct-compound-change',
];

export function generateFlashMentalRound(
  elo: number,
  voiceFriendly = false
): GeneratedDrillProblem {
  const difficulty = eloToDifficulty(elo);
  const pool = voiceFriendly ? FLASH_VOICE_METHODS : FLASH_ALL_MENTAL_METHODS;
  // Para voiceFriendly evitamos resultados decimales y priorizamos enteros exactos
  const maxRetries = voiceFriendly ? 6 : 2;
  let round = generateInfiniteProblem({
    pillarIds: [],
    methodIds: pool,
    difficulty,
    allowDecimals: !voiceFriendly,
  });

  if (voiceFriendly) {
    for (let i = 0; i < maxRetries && !Number.isInteger(round.answer); i++) {
      round = generateInfiniteProblem({
        pillarIds: [],
        methodIds: [
          'add-left-to-right',
          'add-compensation',
          'sub-shopkeeper',
          'sub-constant-diff',
          'mul-halving-doubling',
          'mul-diff-squares',
          'mul-trachtenberg',
          'div-chunking',
        ],
        difficulty: Math.min(3, difficulty) as Difficulty,
        allowDecimals: false,
      });
    }
  }

  return round;
}

/* ============================================================================
 * 2. Radar de Estimación (deslizador acotado con truco mental)
 * ========================================================================== */
export function generateEstimationRound(
  difficulty: Difficulty | 'mixed'
): EstimationRound {
  const diff: Difficulty =
    difficulty === 'mixed' ? (randomInt(1, 5) as Difficulty) : difficulty;

  const families = ['product', 'percent', 'sqrt', 'cbrt', 'pow2', 'division'] as const;
  const family = pickRandom(families);

  switch (family) {
    case 'product': {
      const a = diff <= 2 ? randomInt(18, 69) : randomInt(42, 249);
      const b = diff <= 2 ? randomInt(12, 49) : randomInt(19, 98);
      const exact = a * b;
      const span = Math.max(50, Math.round(exact * 0.45));
      const step = exact >= 5000 ? 50 : exact >= 1000 ? 10 : 5;
      const minSlider = Math.max(0, Math.floor((exact - span) / step) * step);
      const maxSlider = Math.ceil((exact + span) / step) * step;
      const rA = Math.round(a / 10) * 10;
      const rB = Math.round(b / 10) * 10;
      return {
        id: makeId('est'),
        prompt: 'Estima el producto usando redondeo por compensación',
        expression: `${a} × ${b}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step,
        mentalTrick: `Redondea ambos factores: ≈ ${rA} × ${rB} = ${formatEs(rA * rB, 0)}.`,
        methodId: 'mul-area-model',
      };
    }

    case 'percent': {
      const pct = diff <= 2 ? randomInt(11, 49) : randomInt(7, 87);
      const base = diff <= 2 ? randomInt(8, 45) * 20 : randomInt(140, 2800);
      const exact = Number(((pct * base) / 100).toFixed(1));
      const span = Math.max(20, Math.round(exact * 0.5));
      const step = exact >= 500 ? 10 : exact >= 100 ? 5 : 1;
      const minSlider = Math.max(0, Math.floor((exact - span) / step) * step);
      const maxSlider = Math.ceil((exact + span) / step) * step;
      const rPct = Math.round(pct / 10) * 10;
      return {
        id: makeId('est'),
        prompt: 'Estima este porcentaje mentalmente',
        expression: `${pct}% de ${formatEs(base, 0)}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step,
        mentalTrick: `Calcula ${rPct}% como ${rPct / 10} × (10% de ${formatEs(base, 0)}) ≈ ${formatEs((rPct * base) / 100, 0)}.`,
        methodId: 'pct-flip-chunks',
      };
    }

    case 'sqrt': {
      const lo = diff <= 2 ? 30 : diff <= 3 ? 80 : 200;
      const hi = diff <= 2 ? 220 : diff <= 3 ? 900 : 2500;
      const n = randomInt(lo, hi);
      const exact = Number(Math.sqrt(n).toFixed(2));
      const b = Math.round(Math.sqrt(n));
      const r = n - b * b;
      const minSlider = Math.max(0, Math.floor(exact - Math.max(4, exact * 0.35)));
      const maxSlider = Math.ceil(exact + Math.max(4, exact * 0.35));
      return {
        id: makeId('est'),
        prompt: 'Sitúa el valor de la raíz cuadrada',
        expression: `√${formatEs(n, 0)}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step: 0.1,
        mentalTrick: `El cuadrado cercano es ${b}² = ${b * b}. Corrección: ${b} + (${r})/(2·${b}) ≈ ${formatEs(b + r / (2 * b), 2)}.`,
        methodId: 'adv-squares-roots',
      };
    }

    case 'cbrt': {
      const lo = diff <= 2 ? 30 : diff <= 3 ? 500 : 2000;
      const hi = diff <= 2 ? 900 : diff <= 3 ? 15000 : 120000;
      const n = randomInt(lo, hi);
      const exact = Number(Math.cbrt(n).toFixed(2));
      const minSlider = Math.max(0, Math.floor(exact - Math.max(3, exact * 0.35)));
      const maxSlider = Math.ceil(exact + Math.max(3, exact * 0.35));
      const b = Math.round(Math.cbrt(n));
      return {
        id: makeId('est'),
        prompt: 'Estima la raíz cúbica usando cubos conocidos',
        expression: `∛${formatEs(n, 0)}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step: 0.1,
        mentalTrick: `Compara con cubos cercanos: ${b}³ = ${formatEs(b ** 3, 0)}.`,
        methodId: 'adv-cube-root',
      };
    }

    case 'pow2': {
      const expRanges: Record<Difficulty, [number, number]> = {
        1: [6, 10],
        2: [8, 12],
        3: [10, 14],
        4: [11, 16],
        5: [12, 18],
      };
      const [lo, hi] = expRanges[diff];
      const exp = randomInt(lo, hi);
      const exact = Math.pow(2, exp);
      const groups10 = Math.floor(exp / 10);
      const rem = exp % 10;
      const approx = Math.pow(2, rem) * Math.pow(1000, groups10);
      const span = Math.max(20, Math.round(exact * 0.4));
      const step = exact >= 10000 ? 500 : exact >= 1000 ? 50 : 10;
      const minSlider = Math.max(0, Math.floor((exact - span) / step) * step);
      const maxSlider = Math.ceil((exact + span) / step) * step;
      return {
        id: makeId('est'),
        prompt: 'Estima la potencia de 2 usando la regla de Fermi',
        expression: `2^${exp}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step,
        mentalTrick: `2¹⁰ ≈ 1000: 2^${exp} = 2^${rem} × (2¹⁰)^${groups10} ≈ ${formatEs(approx, 0)}.`,
        methodId: 'adv-fermi-log',
      };
    }

    case 'division': {
      const divisor = diff <= 2 ? randomInt(6, 19) : randomInt(13, 67);
      const targetQ = diff <= 2 ? randomInt(12, 85) : randomInt(25, 240);
      const dividend = divisor * targetQ + randomInt(-Math.floor(divisor / 2), Math.floor(divisor / 2));
      const exact = Number((dividend / divisor).toFixed(1));
      const span = Math.max(10, Math.round(exact * 0.4));
      const step = exact >= 100 ? 5 : 1;
      const minSlider = Math.max(0, Math.floor((exact - span) / step) * step);
      const maxSlider = Math.ceil((exact + span) / step) * step;
      return {
        id: makeId('est'),
        prompt: 'Estima el cociente dividiendo en bloques',
        expression: `${formatEs(dividend, 0)} ÷ ${divisor}`,
        exactAnswer: exact,
        minSlider,
        maxSlider,
        step,
        mentalTrick: `Redondea el divisor a ${Math.round(divisor / 10) * 10 || divisor} y busca cuántos bloques caben en ${formatEs(dividend, 0)}.`,
        methodId: 'div-chunking',
      };
    }
  }
}

/* ============================================================================
 * 3. Parejas de Estrategia (Tablero de emparejamiento rápido)
 * ========================================================================== */
function buildMatchPair(kind: number): MatchPairItem {
  switch (kind) {
    case 0: {
      const mid = pickRandom([20, 30, 40, 50, 60, 70, 80, 90]);
      const d = randomInt(1, 6);
      return {
        pairId: makeId('pair'),
        expression: `${mid - d} × ${mid + d}`,
        strategyLabel: 'Diferencia de cuadrados',
        equivalent: `${mid}² − ${d}²`,
        methodId: 'mul-diff-squares',
      };
    }
    case 1: {
      const d1 = randomInt(1, 9);
      const d2 = randomInt(1, 9);
      const a = 100 - d1;
      const b = 100 - d2;
      return {
        pairId: makeId('pair'),
        expression: `${a} × ${b}`,
        strategyLabel: 'Nikhilam base 100',
        equivalent: `(${a} − ${d2}) | ${String(d1 * d2).padStart(2, '0')}`,
        methodId: 'mul-near-base',
      };
    }
    case 2: {
      const a = randomInt(11, 49);
      const base = pickRandom([25, 50, 200, 500]);
      return {
        pairId: makeId('pair'),
        expression: `${a}% de ${base}`,
        strategyLabel: 'Reversibilidad %',
        equivalent: `${base}% de ${a}`,
        methodId: 'pct-flip-chunks',
      };
    }
    case 3: {
      const even = pickRandom([12, 14, 16, 18, 22, 24, 28, 32]);
      const five = pickRandom([15, 25, 35, 45]);
      return {
        pairId: makeId('pair'),
        expression: `${even} × ${five}`,
        strategyLabel: 'Mitad y doble',
        equivalent: `${even / 2} × ${five * 2}`,
        methodId: 'mul-halving-doubling',
      };
    }
    case 4: {
      const base = randomInt(2, 9) * 100;
      const off = randomInt(1, 6);
      const b = base - off;
      const a = randomInt(b + 50, b + 500);
      return {
        pairId: makeId('pair'),
        expression: `${a} − ${b}`,
        strategyLabel: 'Diferencia constante',
        equivalent: `${a + off} − ${base}`,
        methodId: 'sub-constant-diff',
      };
    }
    case 5: {
      const base = randomInt(2, 8) * 100;
      const off = randomInt(1, 5);
      const a = base - off;
      const b = randomInt(120, 480);
      return {
        pairId: makeId('pair'),
        expression: `${a} + ${b}`,
        strategyLabel: 'Imán decimal / compensación',
        equivalent: `${base} + ${b - off}`,
        methodId: 'add-compensation',
      };
    }
    case 6: {
      const n = pickRandom([125, 250, 350, 450, 625, 750, 875]);
      const div = pickRandom([5, 25, 125]);
      const factor = div === 5 ? 2 : div === 25 ? 4 : 8;
      return {
        pairId: makeId('pair'),
        expression: `${n} ÷ ${div}`,
        strategyLabel: 'Escalado proporcional',
        equivalent: `${n * factor} ÷ ${div * factor}`,
        methodId: 'div-scaling',
      };
    }
    case 7: {
      const n = pickRandom([10, 20, 30, 40, 50, 100]);
      return {
        pairId: makeId('pair'),
        expression: `1 + 2 + … + ${n}`,
        strategyLabel: 'Escalera de Gauss',
        equivalent: `${n / 2} × ${n + 1}`,
        methodId: 'alg-gauss-series',
      };
    }
    case 8: {
      const b = randomInt(2, 7);
      let d = randomInt(2, 7);
      if (d === b) d++;
      const a = randomInt(1, b - 1);
      const c = randomInt(1, d - 1);
      return {
        pairId: makeId('pair'),
        expression: `${a}/${b} + ${c}/${d}`,
        strategyLabel: 'Método mariposa',
        equivalent: `(${a * d} + ${b * c}) / ${b * d}`,
        methodId: 'frac-visual-butterfly',
      };
    }
    case 9: {
      const n = randomInt(2, 9) * 10 + 5;
      const tens = Math.floor(n / 10);
      return {
        pairId: makeId('pair'),
        expression: `${n}²`,
        strategyLabel: 'Cuadrado acabado en 5',
        equivalent: `${tens}×${tens + 1} | 25`,
        methodId: 'adv-squares-roots',
      };
    }
    case 10: {
      const n = randomInt(21, 89);
      return {
        pairId: makeId('pair'),
        expression: `${n} × 11`,
        strategyLabel: 'Trachtenberg ×11',
        equivalent: `d + vecino (con 0 a izq.)`,
        methodId: 'mul-trachtenberg',
      };
    }
    default: {
      const p1 = pickRandom([10, 20, 25, 30]);
      const p2 = pickRandom([-10, -20, 10, 20]);
      const net = Number((p1 + p2 + (p1 * p2) / 100).toFixed(1));
      return {
        pairId: makeId('pair'),
        expression: `+${p1}% luego ${p2 >= 0 ? `+${p2}%` : `−${Math.abs(p2)}%`}`,
        strategyLabel: 'Variación compuesta',
        equivalent: `${net >= 0 ? '+' : '−'}${formatEs(Math.abs(net), 1)}% neto`,
        methodId: 'pct-compound-change',
      };
    }
  }
}

export function generateStrategyMatchBoard(pairsCount = 6): MatchPairItem[] {
  const count = Math.max(1, Math.min(12, Math.round(pairsCount)));
  const kinds = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, count);
  return kinds.map((k) => buildMatchPair(k));
}

/* ============================================================================
 * 4. Duelo de Comparación (<, =, >) basado en estructura mental
 * ========================================================================== */
function relationOf(left: number, right: number): '<' | '=' | '>' {
  if (Math.abs(left - right) < 1e-6) return '=';
  return left < right ? '<' : '>';
}

export function generateCompareDuelRound(
  difficulty: Difficulty | 'mixed'
): CompareDuelRound {
  const diff: Difficulty =
    difficulty === 'mixed' ? (randomInt(1, 5) as Difficulty) : difficulty;

  const kinds = [
    'pct-symmetry',
    'diff-squares',
    'fractions',
    'pow2-vs-thousand',
    'sqrt-vs-int',
    'compound-discount',
    'gauss-sum',
    'areas',
  ] as const;

  const kind = pickRandom(kinds);

  switch (kind) {
    case 'pct-symmetry': {
      const x = randomInt(7, diff <= 2 ? 45 : 85);
      const y = pickRandom([20, 25, 40, 50, 60, 80, 120, 200]);
      const variant = randomInt(0, 2);
      const y2 = variant === 0 ? y : variant === 1 ? y + 10 : Math.max(10, y - 10);
      const leftVal = Number(((x * y) / 100).toFixed(4));
      const rightVal = Number(((y2 * x) / 100).toFixed(4));
      return {
        id: makeId('cmp'),
        leftExpr: `${x}% de ${y}`,
        rightExpr: `${y2}% de ${x}`,
        leftValue: leftVal,
        rightValue: rightVal,
        correctRelation: relationOf(leftVal, rightVal),
        shortcutExplanation:
          variant === 0
            ? `Por reversibilidad, x% de y SIEMPRE es igual a y% de x (${formatEs(leftVal)}).`
            : `Por reversibilidad, ${x}% de ${y} = ${y}% de ${x}; solo compara ${y} frente a ${y2}.`,
        methodId: 'pct-flip-chunks',
      };
    }

    case 'diff-squares': {
      const a = pickRandom([10, 20, 30, 40, 50, 60, 80, 100]);
      const d = randomInt(1, diff <= 2 ? 5 : 9);
      const isEqualForm = randomUnit() > 0.6;
      const leftVal = (a - d) * (a + d);
      const rightVal = isEqualForm ? a * a - d * d : a * a;
      return {
        id: makeId('cmp'),
        leftExpr: `${a - d} × ${a + d}`,
        rightExpr: isEqualForm ? `${a}² − ${d}²` : `${a}²`,
        leftValue: leftVal,
        rightValue: rightVal,
        correctRelation: relationOf(leftVal, rightVal),
        shortcutExplanation: isEqualForm
          ? `Identidad exacta: (a − d)(a + d) = a² − d² = ${formatEs(leftVal, 0)}.`
          : `(a − d)(a + d) = a² − d², que siempre es ${d * d} menor que a².`,
        methodId: 'mul-diff-squares',
      };
    }

    case 'fractions': {
      const b = randomInt(3, diff <= 2 ? 8 : 13);
      let d = randomInt(3, diff <= 2 ? 9 : 14);
      if (d === b) d++;
      const a = randomInt(1, b - 1);
      const c = randomInt(1, d - 1);
      const leftVal = Number((a / b).toFixed(4));
      const rightVal = Number((c / d).toFixed(4));
      const wingL = a * d;
      const wingR = c * b;
      return {
        id: makeId('cmp'),
        leftExpr: `${a}/${b}`,
        rightExpr: `${c}/${d}`,
        leftValue: leftVal,
        rightValue: rightVal,
        correctRelation: relationOf(wingL, wingR),
        shortcutExplanation: `Multiplica en cruz (mariposa): ${a}×${d} = ${wingL} vs ${c}×${b} = ${wingR}.`,
        methodId: 'frac-visual-butterfly',
      };
    }

    case 'pow2-vs-thousand': {
      const exp = pickRandom([9, 10, 11, 12, 20]);
      const leftVal = Math.pow(2, exp);
      const rightVal =
        exp === 10
          ? pickRandom([1000, 1024])
          : exp === 9
          ? 500
          : exp === 11
          ? 2000
          : exp === 12
          ? 4000
          : 1000000;
      return {
        id: makeId('cmp'),
        leftExpr: `2^${exp}`,
        rightExpr: formatEs(rightVal, 0),
        leftValue: leftVal,
        rightValue: rightVal,
        correctRelation: relationOf(leftVal, rightVal),
        shortcutExplanation: `Regla de Fermi: 2¹⁰ = 1024, así que 2^${exp} = ${formatEs(leftVal, 0)}.`,
        methodId: 'adv-fermi-log',
      };
    }

    case 'sqrt-vs-int': {
      const k = randomInt(5, diff <= 2 ? 12 : 25);
      const delta = randomInt(-4, 4);
      const n = k * k + delta;
      const leftVal = Number(Math.sqrt(n).toFixed(4));
      return {
        id: makeId('cmp'),
        leftExpr: `√${n}`,
        rightExpr: `${k}`,
        leftValue: leftVal,
        rightValue: k,
        correctRelation: relationOf(n, k * k),
        shortcutExplanation: `Eleva ambos al cuadrado: ${n} frente a ${k}² = ${k * k}.`,
        methodId: 'adv-squares-roots',
      };
    }

    case 'compound-discount': {
      const p1 = pickRandom([10, 20, 25, 30]);
      const p2 = pickRandom([10, 20, 25]);
      // Precio final tras dos descuentos vs descuento único (p1+p2)%
      const finalCompound = Number((100 * (1 - p1 / 100) * (1 - p2 / 100)).toFixed(2));
      const finalDirect = 100 - (p1 + p2);
      return {
        id: makeId('cmp'),
        leftExpr: `Precio tras −${p1}% y luego −${p2}%`,
        rightExpr: `Precio tras −${p1 + p2}% directo`,
        leftValue: finalCompound,
        rightValue: finalDirect,
        correctRelation: relationOf(finalCompound, finalDirect),
        shortcutExplanation: `Dos descuentos encadenados siempre dejan un precio MAYOR (${formatEs(finalCompound)} vs ${formatEs(finalDirect)}) porque el segundo se aplica sobre una base más pequeña.`,
        methodId: 'pct-compound-change',
      };
    }

    case 'gauss-sum': {
      const n = pickRandom([10, 12, 15, 20, 25, 30, 50]);
      const leftVal = (n * (n + 1)) / 2;
      const offset = pickRandom([-20, -10, 0, 10, 25]);
      const rightVal = leftVal + offset;
      return {
        id: makeId('cmp'),
        leftExpr: `1 + 2 + … + ${n}`,
        rightExpr: `${formatEs(rightVal, 0)}`,
        leftValue: leftVal,
        rightValue: rightVal,
        correctRelation: relationOf(leftVal, rightVal),
        shortcutExplanation: `Por Gauss: ${n}×(${n}+1)/2 = ${formatEs(leftVal, 0)}.`,
        methodId: 'alg-gauss-series',
      };
    }

    case 'areas': {
      const s = randomInt(6, diff <= 2 ? 12 : 20);
      const d = randomInt(1, Math.min(5, s - 2));
      const rectArea = (s - d) * (s + d);
      const sqArea = s * s;
      const samePerim = randomUnit() > 0.35;
      if (samePerim) {
        return {
          id: makeId('cmp'),
          leftExpr: `Área rect. ${s - d}×${s + d}`,
          rightExpr: `Área cuad. ${s}×${s}`,
          leftValue: rectArea,
          rightValue: sqArea,
          correctRelation: relationOf(rectArea, sqArea),
          shortcutExplanation: `A igual perímetro (${4 * s}), el cuadrado SIEMPRE tiene más área: ${s}² − ${d}² = ${rectArea} < ${sqArea}.`,
          methodId: 'mul-diff-squares',
        };
      }
      return {
        id: makeId('cmp'),
        leftExpr: `Área cuad. ${s}×${s}`,
        rightExpr: `Área rect. ${s - d}×${s + d}`,
        leftValue: sqArea,
        rightValue: rectArea,
        correctRelation: relationOf(sqArea, rectArea),
        shortcutExplanation: `A igual perímetro, el cuadrado maximiza el área: ${sqArea} > ${rectArea}.`,
        methodId: 'mul-diff-squares',
      };
    }
  }
}
