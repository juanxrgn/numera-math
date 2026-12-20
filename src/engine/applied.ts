import type {
  Difficulty,
  DoomsdayWheelData,
  FermiScaleData,
  FermiScaleStep,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

/* ============================================================================
 * 1. Calendario Mental — Algoritmo Doomsday de Conway
 * ========================================================================== */
const WEEKDAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

const MONTH_NAMES = [
  '',
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

function centuryAnchor(year: number): number {
  const century = Math.floor(year / 100);
  // 1800 -> 5 (Vie), 1900 -> 3 (Mié), 2000 -> 2 (Mar), 2100 -> 0 (Dom)
  return [2, 0, 5, 3][((century % 4) + 4) % 4];
}

function monthDoomsday(year: number, month: number): number {
  const leap = isLeapYear(year);
  switch (month) {
    case 1:
      return leap ? 4 : 3;
    case 2:
      return leap ? 29 : 28;
    case 3:
      return 14;
    case 4:
      return 4;
    case 5:
      return 9;
    case 6:
      return 6;
    case 7:
      return 11;
    case 8:
      return 8;
    case 9:
      return 5;
    case 10:
      return 10;
    case 11:
      return 7;
    case 12:
      return 12;
    default:
      return 14;
  }
}

function solveDoomsday(inputs: MethodInputs): MethodTrace {
  const year = Math.max(1800, Math.min(2199, Math.round(inputs.c ?? 1969)));
  const month = Math.max(1, Math.min(12, Math.round(inputs.b)));
  const maxDay = daysInMonth(year, month);
  const day = Math.max(1, Math.min(maxDay, Math.round(inputs.a)));
  const leap = isLeapYear(year);

  const centuryAnchorDay = centuryAnchor(year);
  const centuryAnchorName = WEEKDAY_NAMES[centuryAnchorDay];
  const yearInCentury = year % 100;
  const q12 = Math.floor(yearInCentury / 12);
  const rem12 = yearInCentury % 12;
  const q4 = Math.floor(rem12 / 4);
  const yearDoomsday = (centuryAnchorDay + q12 + rem12 + q4) % 7;
  const yearDoomsdayName = WEEKDAY_NAMES[yearDoomsday];

  const monthDoomsdayDate = monthDoomsday(year, month);
  const dayOffset = day - monthDoomsdayDate;
  const finalWeekday = (((yearDoomsday + dayOffset) % 7) + 7) % 7;
  const finalWeekdayName = WEEKDAY_NAMES[finalWeekday];

  const dateText = `${day} de ${MONTH_NAMES[month]} de ${year}`;
  const centuryBase = Math.floor(year / 100) * 100;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Ancla del siglo ${centuryBase}s: ${centuryAnchorName} (${centuryAnchorDay})`,
      narration: `John Conway memorizó solo cuatro anclas de siglo: 1800→Viernes (5), 1900→Miércoles (3), 2000→Martes (2) y 2100→Domingo (0). Para ${year}, arrancamos en ${centuryAnchorName} (${centuryAnchorDay}).`,
      expression: `Siglo ${centuryBase} → ${centuryAnchorName} (${centuryAnchorDay})`,
      runningValue: centuryAnchorName,
      highlightKey: 'century',
      visualData: { centuryBase, centuryAnchorDay, centuryAnchorName },
    },
    {
      index: 1,
      title: `Calcula el código del año (${String(yearInCentury).padStart(2, '0')})`,
      narration: `Dividimos ${yearInCentury} entre 12: cabe ${q12} veces y sobran ${rem12}. Además, en ${rem12} caben ${q4} bisiestos (⌊${rem12}/4⌋ = ${q4}). Sumamos al ancla: (${centuryAnchorDay} + ${q12} + ${rem12} + ${q4}) mod 7 = ${yearDoomsday} (${yearDoomsdayName}).`,
      expression: `${centuryAnchorDay} + ${q12} + ${rem12} + ${q4} ≡ ${yearDoomsday} (mod 7)`,
      runningValue: `Doomsday ${year} = ${yearDoomsdayName}`,
      highlightKey: 'year',
      visualData: { yearInCentury, q12, rem12, q4, yearDoomsday },
    },
    {
      index: 2,
      title: `Fecha Doomsday de ${MONTH_NAMES[month]}: día ${monthDoomsdayDate}`,
      narration:
        month <= 2
          ? `Como ${year} ${leap ? 'ES bisiesto' : 'NO es bisiesto'}, el día ancla de ${MONTH_NAMES[month]} es el ${monthDoomsdayDate}/${month}. Ese día cayó en ${yearDoomsdayName}.`
          : `Por la regla mnemotécnica (4/4, 6/6, 8/8, 10/10, 12/12, "9 a 5 en 7/11", Pi 14/3), el ancla de ${MONTH_NAMES[month]} es siempre el ${monthDoomsdayDate}/${month} (${yearDoomsdayName}).`,
      expression: `${monthDoomsdayDate}/${month}/${year} = ${yearDoomsdayName}`,
      runningValue: `${monthDoomsdayDate}/${month} (${yearDoomsdayName})`,
      highlightKey: 'month-anchor',
      visualData: { monthDoomsdayDate, leap },
    },
    {
      index: 3,
      title: `Salta ${dayOffset >= 0 ? `+${dayOffset}` : dayOffset} días en el reloj semanal`,
      narration: `Desde el ${monthDoomsdayDate} hasta el ${day} hay una diferencia de ${dayOffset >= 0 ? `+${dayOffset}` : dayOffset} días. Girando en la rueda de 7 días desde ${yearDoomsdayName} (${yearDoomsday}), caemos exactamente en ${finalWeekdayName} (${finalWeekday}).`,
      expression: `(${yearDoomsday} ${dayOffset >= 0 ? '+' : '−'} ${Math.abs(dayOffset)}) mod 7 = ${finalWeekday} (${finalWeekdayName})`,
      runningValue: finalWeekdayName,
      highlightKey: 'done',
      visualData: { dayOffset, finalWeekday, finalWeekdayName },
    },
  ];

  const visual: DoomsdayWheelData = {
    kind: 'doomsday-wheel',
    day,
    month,
    year,
    centuryAnchorDay,
    centuryAnchorName,
    yearInCentury,
    q12,
    rem12,
    q4,
    yearDoomsday,
    yearDoomsdayName,
    monthDoomsdayDate,
    dayOffset,
    finalWeekday,
    finalWeekdayName,
  };

  return {
    methodId: 'adv-doomsday-calendar',
    visualizer: 'doomsday-wheel',
    inputs: { a: day, b: month, c: year },
    problemText: `¿Qué día cayó el ${dateText}?`,
    answer: finalWeekday,
    formattedAnswer: finalWeekdayName,
    exactNote: `Código numérico: ${finalWeekday} = ${finalWeekdayName} (0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb).${leap ? ' Año bisiesto.' : ''}`,
    steps,
    visual,
    visualSummary: {
      dateText,
      finalWeekday,
      finalWeekdayName,
      yearDoomsdayName,
      monthDoomsdayDate,
    },
  };
}

function generateDoomsday(difficulty: Difficulty) {
  let year: number;
  if (difficulty === 1) year = randInt(2020, 2028);
  else if (difficulty === 2) year = randInt(2000, 2035);
  else if (difficulty === 3) year = randInt(1950, 2050);
  else if (difficulty === 4) year = randInt(1900, 2099);
  else year = randInt(1800, 2199);

  const month = randInt(1, 12);
  const day = randInt(1, daysInMonth(year, month));
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return {
    inputs: { a: day, b: month, c: year },
    prompt: `¿Qué día fue el ${day}/${month}/${year}? (0=Dom..6=Sáb)`,
    answer: weekday,
  };
}

/* ============================================================================
 * 2. Estimación de Fermi, Potencias de 2 y Log₁₀ Mental
 * ========================================================================== */
const LOG10_TABLE: Record<number, number> = {
  1: 0,
  2: 0.301,
  3: 0.477,
  4: 0.602,
  5: 0.699,
  6: 0.778,
  7: 0.845,
  8: 0.903,
  9: 0.954,
  10: 1,
};

function formatCompact(n: number): string {
  if (n >= 1e12) return `${formatEs(Number((n / 1e12).toFixed(2)))} B`;
  if (n >= 1e9) return `${formatEs(Number((n / 1e9).toFixed(2)))} mil M`;
  if (n >= 1e6) return `${formatEs(Number((n / 1e6).toFixed(2)))} M`;
  if (n >= 1e4) return `${formatEs(Number((n / 1e3).toFixed(1)))} K`;
  return formatEs(n);
}

function solveFermiPower2(rawExp: number): MethodTrace {
  const exp = Math.max(0, Math.min(40, Math.round(rawExp)));
  const exactResult = Math.pow(2, exp);
  const groups10 = Math.floor(exp / 10);
  const remExp = exp % 10;
  const remPow = Math.pow(2, remExp);
  const mentalApprox = remPow * Math.pow(1000, groups10);
  const approxErrorPct =
    exactResult > 0
      ? Number((((exactResult - mentalApprox) / exactResult) * 100).toFixed(1))
      : 0;

  const maxLog = Math.max(Math.log10(Math.max(10, exactResult)), 10 * Math.log10(2), 1);
  const baseExps = [0, 10, 20, 30, 40].filter((e) => e <= Math.max(exp + 4, 20));
  if (!baseExps.includes(exp)) baseExps.push(exp);
  baseExps.sort((x, y) => x - y);

  const maxShownExp = Math.max(...baseExps, 1);
  const markers: FermiScaleStep[] = baseExps.map((e) => {
    const val = Math.pow(2, e);
    const label =
      e === exp
        ? `2^${e} (meta)`
        : e === 10
        ? '≈ 1 mil'
        : e === 20
        ? '≈ 1 millón'
        : e === 30
        ? '≈ 10⁹'
        : e === 40
        ? '≈ 10¹²'
        : `2^${e}`;
    return {
      label,
      exponentLabel: `2^${e}`,
      valueText: formatCompact(val),
      positionRatio: Number((e / maxShownExp).toFixed(4)),
      highlight: e === exp,
    };
  });

  const scaleNames = ['unidades', 'miles (K)', 'millones (M)', 'miles de millones (G)', 'billones (T)'];
  const summaryText = `2^${exp} ≈ ${remPow} × 10^${3 * groups10} (${formatCompact(mentalApprox)})`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Usa la regla de oro de Fermi: 2¹⁰ ≈ 10³',
      narration: `Como 2¹⁰ = 1024 ≈ 1000, cada bloque de 10 en el exponente multiplica aproximadamente por mil (2¹⁰ ≈ mil, 2²⁰ ≈ millón, 2³⁰ ≈ mil millones).`,
      expression: `${exp} = ${groups10} × 10 + ${remExp}`,
      runningValue: `${groups10} bloque(s) de 10 + ${remExp}`,
      highlightKey: 'split',
      visualData: { exp, groups10, remExp },
    },
    {
      index: 1,
      title: `Calcula el resto pequeño: 2^${remExp} = ${remPow}`,
      narration: `Las potencias pequeñas de 2 son fáciles de recordar: 2^${remExp} = ${remPow}. Lo emparejamos con ${scaleNames[Math.min(groups10, scaleNames.length - 1)]}.`,
      expression: `2^${exp} = 2^${remExp} × (2¹⁰)^${groups10} ≈ ${remPow} × 10^${3 * groups10}`,
      runningValue: formatCompact(mentalApprox),
      highlightKey: 'approx',
      visualData: { remPow, mentalApprox },
    },
    {
      index: 2,
      title: 'Valor exacto en escala logarítmica',
      narration: `El valor exacto de 2^${exp} es ${formatEs(exactResult)}. La regla mental da ${formatEs(mentalApprox)} (error de solo ${formatEs(approxErrorPct)}% respecto al valor real).`,
      expression: `2^${exp} = ${formatEs(exactResult)}`,
      runningValue: exactResult,
      highlightKey: 'done',
      visualData: { exactResult, mentalApprox, approxErrorPct, maxLog },
    },
  ];

  const visual: FermiScaleData = {
    kind: 'fermi-scale',
    mode: 'power2',
    input: exp,
    exactResult,
    mentalApprox,
    summaryText,
    markers,
  };

  return {
    methodId: 'adv-fermi-log',
    visualizer: 'fermi-scale',
    inputs: { a: exp, b: 0 },
    problemText: `2^${exp}`,
    answer: exactResult,
    formattedAnswer: formatEs(exactResult),
    exactNote: `Estimación de Fermi (2¹⁰ ≈ 10³): ${formatCompact(mentalApprox)} · Error: ${formatEs(approxErrorPct)}%.`,
    steps,
    visual,
    visualSummary: {
      mode: 'power2',
      exp,
      groups10,
      remExp,
      mentalApprox,
      exactResult,
    },
  };
}

function solveFermiLog10(rawVal: number): MethodTrace {
  const val = Math.max(1, rawVal);
  const exactRaw = Math.log10(val);
  const exactResult = Number(exactRaw.toFixed(4));
  const answer = Number(exactRaw.toFixed(2));

  const order = Math.floor(exactRaw);
  const mantissa = val / Math.pow(10, order);
  const lowM = Math.max(1, Math.min(9, Math.floor(mantissa)));
  const highM = lowM + 1;
  const frac = mantissa - lowM;
  const approxMantissaLog =
    LOG10_TABLE[lowM] + frac * (LOG10_TABLE[highM] - LOG10_TABLE[lowM]);
  const mentalApprox = Number((order + approxMantissaLog).toFixed(3));

  const maxOrder = Math.max(order + 1, 2);
  const markers: FermiScaleStep[] = [];
  for (let k = 0; k <= Math.min(maxOrder, 6); k++) {
    markers.push({
      label: `10^${k}`,
      exponentLabel: `log = ${k}`,
      valueText: formatCompact(Math.pow(10, k)),
      positionRatio: Number((k / Math.min(maxOrder, 6)).toFixed(4)),
    });
  }
  const denom = Math.min(maxOrder, 6);
  const inputPos = Math.max(0, Math.min(1, exactRaw / Math.max(1, denom)));
  markers.push({
    label: formatCompact(val),
    exponentLabel: `≈ ${formatEs(answer)}`,
    valueText: `log₁₀ = ${formatEs(exactResult)}`,
    positionRatio: Number(inputPos.toFixed(4)),
    highlight: true,
  });
  markers.sort((x, y) => x.positionRatio - y.positionRatio);

  const summaryText = `log₁₀(${formatEs(val)}) ≈ ${order} + ${formatEs(Number(approxMantissaLog.toFixed(3)))} = ${formatEs(mentalApprox)}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Encuentra el orden de magnitud (notación científica)',
      narration: `Escribimos ${formatEs(val)} como mantisa × potencia de 10: ${formatEs(Number(mantissa.toFixed(3)))} × 10^${order}. La parte entera del logaritmo es directamente ${order}.`,
      expression: `${formatEs(val)} = ${formatEs(Number(mantissa.toFixed(3)))} × 10^${order}`,
      runningValue: `Entero = ${order}`,
      highlightKey: 'order',
      visualData: { order, mantissa },
    },
    {
      index: 1,
      title: 'Usa las mantisas clave (log2=0,301 · log3=0,477 · log5=0,699)',
      narration: `La mantisa ${formatEs(Number(mantissa.toFixed(3)))} está entre ${lowM} (log=${LOG10_TABLE[lowM]}) y ${highM} (log=${LOG10_TABLE[highM]}). Interpolando mentalmente obtenemos ≈ ${formatEs(Number(approxMantissaLog.toFixed(3)))}.`,
      expression: `log₁₀(${formatEs(Number(mantissa.toFixed(3)))}) ≈ ${formatEs(Number(approxMantissaLog.toFixed(3)))}`,
      runningValue: formatEs(mentalApprox),
      highlightKey: 'mantissa',
      visualData: { lowM, highM, approxMantissaLog },
    },
    {
      index: 2,
      title: 'Suma orden + mantisa logarítmica',
      narration: `Combinamos: ${order} + ${formatEs(Number(approxMantissaLog.toFixed(3)))} ≈ ${formatEs(mentalApprox)}. El valor exacto es ${formatEs(exactResult)} (redondeado a 2 decimales: ${formatEs(answer)}).`,
      expression: `log₁₀(${formatEs(val)}) = ${formatEs(exactResult)}`,
      runningValue: answer,
      highlightKey: 'done',
      visualData: { exactResult, mentalApprox },
    },
  ];

  const visual: FermiScaleData = {
    kind: 'fermi-scale',
    mode: 'log10',
    input: val,
    exactResult,
    mentalApprox,
    summaryText,
    markers,
  };

  return {
    methodId: 'adv-fermi-log',
    visualizer: 'fermi-scale',
    inputs: { a: val, b: 1 },
    problemText: `log₁₀(${formatEs(val)})`,
    answer,
    formattedAnswer: formatEs(answer),
    exactNote: `Estimación mental con mantisas: ${formatEs(mentalApprox)} · Exacto (4 dec.): ${formatEs(exactResult)}.`,
    steps,
    visual,
    visualSummary: {
      mode: 'log10',
      order,
      mantissa: Number(mantissa.toFixed(3)),
      mentalApprox,
      exactResult,
    },
  };
}

function solveFermiLog(inputs: MethodInputs): MethodTrace {
  const mode = Math.round(inputs.b) === 1 ? 1 : 0;
  return mode === 1 ? solveFermiLog10(inputs.a) : solveFermiPower2(inputs.a);
}

function generateFermiLog(difficulty: Difficulty) {
  const isLog = difficulty >= 2 && Math.random() > 0.5;
  if (!isLog) {
    const expRanges: Record<Difficulty, [number, number]> = {
      1: [4, 10],
      2: [6, 13],
      3: [8, 16],
      4: [10, 20],
      5: [12, 24],
    };
    const [min, max] = expRanges[difficulty];
    const exp = randInt(min, max);
    return {
      inputs: { a: exp, b: 0 },
      prompt: `2^${exp}`,
      answer: Math.pow(2, exp),
    };
  }

  const friendlyVals = [2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 5000, 10000, 100000];
  const sliceEnd = Math.min(friendlyVals.length, 4 + difficulty * 3);
  const val = friendlyVals[randInt(0, sliceEnd - 1)];
  return {
    inputs: { a: val, b: 1 },
    prompt: `log₁₀(${val})`,
    answer: Number(Math.log10(val).toFixed(2)),
  };
}

export const APPLIED_METHODS: MathMethodDefinition[] = [
  {
    id: 'adv-doomsday-calendar',
    pillar: 'applied',
    name: 'Calendario Mental (Doomsday de Conway)',
    shortName: 'Doomsday',
    tagline: 'Descubre el día de la semana de cualquier fecha entre 1800 y 2199 en segundos.',
    difficulty: 4,
    everydayScore: 3,
    visualizer: 'doomsday-wheel',
    inputSpecs: [
      { key: 'a', label: 'Día', min: 1, max: 31, defaultValue: 20 },
      { key: 'b', label: 'Mes', min: 1, max: 12, defaultValue: 7 },
      { key: 'c', label: 'Año', min: 1800, max: 2199, defaultValue: 1969 },
    ],
    presets: [
      { label: '20/07/1969 (Luna)', inputs: { a: 20, b: 7, c: 1969 } },
      { label: '01/01/2000 (Milenio)', inputs: { a: 1, b: 1, c: 2000 } },
      { label: '29/02/2024 (Bisiesto)', inputs: { a: 29, b: 2, c: 2024 } },
      { label: '14/03/1879 (Einstein)', inputs: { a: 14, b: 3, c: 1879 } },
    ],
    whenToUse: [
      'Saber al instante qué día cayó una fecha histórica, un cumpleaños o una cita futura.',
      'Entrenar aritmética modular (mod 7) de forma divertida y memorable.',
      'Impresionar a cualquiera calculando fechas en 10 segundos sin mirar el móvil.',
    ],
    mentalTrigger: 'Ancla de siglo + (y/12 + resto + resto/4) mod 7 → salta desde la fecha Doomsday del mes.',
    schoolComparison: {
      schoolTitle: 'Consultar un calendario o contar semanas a mano',
      schoolSteps: [
        'Imposible saber mentalmente qué día fue el 20 de julio de 1969.',
        'Requiere sumar cientos de días considerando años bisiestos.',
      ],
      schoolCognitiveLoad: 'Inviable sin una fórmula de reducción modular.',
      numeraAdvantage: 'En 4 pasos cortos (módulo 7 y división por 12) obtienes el día exacto de cualquier siglo.',
      mentalStepsSaved: 'Convierte 400 años de calendario en 4 sumas diminutas.',
    },
    solve: solveDoomsday,
    generateProblem: generateDoomsday,
  },
  {
    id: 'adv-fermi-log',
    pillar: 'applied',
    name: 'Estimación de Fermi, 2ⁿ y Log₁₀ Mental',
    shortName: 'Fermi / Log₁₀',
    tagline: 'Domina los órdenes de magnitud usando 2¹⁰ ≈ 10³ y las tres mantisas clave.',
    difficulty: 4,
    everydayScore: 3,
    visualizer: 'fermi-scale',
    inputSpecs: [
      {
        key: 'a',
        label: 'Valor (exponente o n)',
        min: 1,
        max: 1000000,
        defaultValue: 16,
        hint: 'En modo 2ⁿ usa 1..40; en modo Log₁₀ usa 1..1000000',
      },
      {
        key: 'b',
        label: 'Modo',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
        options: [
          { value: 0, label: 'Potencia 2ⁿ' },
          { value: 1, label: 'Log₁₀(n)' },
        ],
      },
    ],
    presets: [
      { label: '2¹⁶ (65536)', inputs: { a: 16, b: 0 } },
      { label: '2²⁰ (≈1 millón)', inputs: { a: 20, b: 0 } },
      { label: 'log₁₀(200)', inputs: { a: 200, b: 1 } },
      { label: 'log₁₀(5000)', inputs: { a: 5000, b: 1 } },
    ],
    whenToUse: [
      'Estimar capacidades de memoria (KB, MB, GB), crecimiento exponencial o escalas científicas.',
      'Calcular mentalmente decibelios, pH, escala Richter y cualquier magnitud logarítmica.',
      'Detectar rápidamente si un presupuesto, población o resultado científico tiene sentido.',
    ],
    mentalTrigger: '2¹⁰ ≈ 10³ · log(2) ≈ 0,30 · log(3) ≈ 0,48 · log(5) ≈ 0,70.',
    schoolComparison: {
      schoolTitle: 'Depender ciegamente de la tecla log o 2^x',
      schoolSteps: [
        'Sin calculadora, los logaritmos parecen una caja negra inexplicable.',
        'Multiplicar 2 por sí mismo 20 veces es lento y propenso a errores.',
      ],
      schoolCognitiveLoad: 'Ceguera numérica: no sabes ni cuántos ceros debería tener la respuesta.',
      numeraAdvantage: 'Agrupas potencias de 10 en exponentes de 2 y lees log₁₀ como "orden + mantisa".',
      mentalStepsSaved: 'Intuición real de científico e ingeniero en segundos.',
    },
    solve: solveFermiLog,
    generateProblem: generateFermiLog,
  },
];
