import { pickRandom, randomInt, randomUnit } from './proceduralGenerator';

export type EverydayCategoryId =
  | 'discounts'
  | 'tips'
  | 'vat'
  | 'finance'
  | 'travel'
  | 'kitchen';

export interface EverydayCategoryInfo {
  id: EverydayCategoryId;
  title: string;
  subtitle: string;
  color: string;
  icon: string;
  mentalTrick: string;
}

export interface EverydayChallenge {
  id: string;
  category: EverydayCategoryId;
  prompt: string;
  hint: string;
  shortcutExplanation: string;
  answer: number;
  unit: string;
  tolerance: number;
}

export const EVERYDAY_CATEGORIES: EverydayCategoryInfo[] = [
  {
    id: 'discounts',
    title: 'Descuentos y Compras',
    subtitle: 'Rebajas encadenadas y precio por kilo',
    color: '#f43f5e',
    icon: 'Tag',
    mentalTrick: 'Un 20% + 10% NO es 30%: es 100 − (0,8 × 0,9)×100 = 28% real.',
  },
  {
    id: 'tips',
    title: 'Propinas y Cuentas',
    subtitle: 'Cálculo instantáneo y reparto entre amigos',
    color: '#10b981',
    icon: 'Utensils',
    mentalTrick: '10% es correr la coma 1 lugar; 15% es ese 10% más su mitad.',
  },
  {
    id: 'vat',
    title: 'IVA e Impuestos',
    subtitle: 'Sumar y extraer el IVA sin confundirse',
    color: '#f59e0b',
    icon: 'Receipt',
    mentalTrick: 'Quitar el 21% de IVA NO es restar 21%: es dividir el total entre 1,21.',
  },
  {
    id: 'finance',
    title: 'Finanzas e Interés',
    subtitle: 'Regla del 72 y crecimiento compuesto',
    color: '#06b6d4',
    icon: 'TrendingUp',
    mentalTrick: 'Divide 72 entre el interés anual y sabrás en cuántos años se duplica tu dinero.',
  },
  {
    id: 'travel',
    title: 'Viajes y Combustible',
    subtitle: 'Tiempo de llegada, litros y gasto real',
    color: '#8b5cf6',
    icon: 'Car',
    mentalTrick: '60 km/h = 1 km por minuto; 120 km/h = 2 km por minuto.',
  },
  {
    id: 'kitchen',
    title: 'Cocina y Proporciones',
    subtitle: 'Escala recetas para cualquier número de invitados',
    color: '#0ea5e9',
    icon: 'ChefHat',
    mentalTrick: 'De 4 a 6 comensales es multiplicar todo por 1,5 (original + su mitad).',
  },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function fmt(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n);
}

export function calcSequentialDiscount(
  price: number,
  d1: number,
  d2: number
): {
  afterFirst: number;
  finalPrice: number;
  effectiveDiscountPct: number;
  totalSaved: number;
  naiveWrongDiscountPct: number;
  shortcutSteps: string[];
} {
  const afterFirst = round2(price * (1 - d1 / 100));
  const finalPrice = round2(afterFirst * (1 - d2 / 100));
  const totalSaved = round2(price - finalPrice);
  const naiveWrongDiscountPct = round2(d1 + d2);
  const effectiveDiscountPct = round2((1 - (1 - d1 / 100) * (1 - d2 / 100)) * 100);
  const overlapPct = round2((d1 * d2) / 100);

  return {
    afterFirst,
    finalPrice,
    effectiveDiscountPct,
    totalSaved,
    naiveWrongDiscountPct,
    shortcutSteps: [
      `Primer descuento (${d1}%): ${fmt(price)} × ${fmt(1 - d1 / 100)} = ${fmt(afterFirst)}.`,
      `Segundo descuento (${d2}% sobre el nuevo precio): ${fmt(afterFirst)} × ${fmt(1 - d2 / 100)} = ${fmt(finalPrice)}.`,
      `Atajo mental de descuento real: ${d1} + ${d2} − (${d1}×${d2})/100 = ${naiveWrongDiscountPct} − ${fmt(overlapPct)} = ${fmt(effectiveDiscountPct)}%.`,
      `Ahorro total: ${fmt(totalSaved)} (no ${fmt(naiveWrongDiscountPct)}%, porque el segundo descuento se aplica sobre un precio ya rebajado).`,
    ],
  };
}

export function calcUnitPrice(
  priceA: number,
  gramsA: number,
  priceB: number,
  gramsB: number
): {
  pricePerKgA: number;
  pricePerKgB: number;
  winner: 'A' | 'B' | 'tie';
  savingsPct: number;
  shortcutSteps: string[];
} {
  const safeGramsA = Math.max(1, gramsA);
  const safeGramsB = Math.max(1, gramsB);
  const pricePerKgA = round2((priceA / safeGramsA) * 1000);
  const pricePerKgB = round2((priceB / safeGramsB) * 1000);

  let winner: 'A' | 'B' | 'tie' = 'tie';
  let savingsPct = 0;

  if (Math.abs(pricePerKgA - pricePerKgB) < 0.01) {
    winner = 'tie';
    savingsPct = 0;
  } else if (pricePerKgA < pricePerKgB) {
    winner = 'A';
    savingsPct = round2(((pricePerKgB - pricePerKgA) / pricePerKgB) * 100);
  } else {
    winner = 'B';
    savingsPct = round2(((pricePerKgA - pricePerKgB) / pricePerKgA) * 100);
  }

  return {
    pricePerKgA,
    pricePerKgB,
    winner,
    savingsPct,
    shortcutSteps: [
      `Normaliza ambos productos a 1 kg (1000 g) multiplicando el precio por 1000 ÷ gramos.`,
      `Opción A: (${fmt(priceA)} ÷ ${safeGramsA}) × 1000 = ${fmt(pricePerKgA)} / kg.`,
      `Opción B: (${fmt(priceB)} ÷ ${safeGramsB}) × 1000 = ${fmt(pricePerKgB)} / kg.`,
      winner === 'tie'
        ? 'Empate exacto en precio por kilo.'
        : `Gana la opción ${winner}: ahorras un ${fmt(savingsPct)}% por cada kilo comprado.`,
    ],
  };
}

export function calcTipSplit(
  bill: number,
  tipPct: number,
  people: number
): {
  tipAmount: number;
  totalWithTip: number;
  perPerson: number;
  shortcutSteps: string[];
} {
  const safePeople = Math.max(1, Math.round(people));
  const tipAmount = round2((bill * tipPct) / 100);
  const totalWithTip = round2(bill + tipAmount);
  const perPerson = round2(totalWithTip / safePeople);
  const tenPct = round2(bill / 10);

  return {
    tipAmount,
    totalWithTip,
    perPerson,
    shortcutSteps: [
      `Ancla del 10%: corre la coma un lugar → ${fmt(tenPct)}.`,
      `Propina del ${tipPct}%: ${fmt(bill)} × ${tipPct}% = ${fmt(tipAmount)}.`,
      `Total con propina: ${fmt(bill)} + ${fmt(tipAmount)} = ${fmt(totalWithTip)}.`,
      `Entre ${safePeople} persona${safePeople === 1 ? '' : 's'}: ${fmt(totalWithTip)} ÷ ${safePeople} = ${fmt(perPerson)} cada una.`,
    ],
  };
}

export function calcVatForward(
  net: number,
  rate = 21
): {
  vat: number;
  gross: number;
  shortcutSteps: string[];
} {
  const vat = round2((net * rate) / 100);
  const gross = round2(net + vat);
  const multiplier = round2(1 + rate / 100);

  return {
    vat,
    gross,
    shortcutSteps: [
      `Parte de la base imponible (sin IVA): ${fmt(net)}.`,
      rate === 21
        ? `Atajo IVA 21%: 20% (${fmt(round2(net * 0.2))}) + 1% (${fmt(round2(net * 0.01))}) = ${fmt(vat)}.`
        : `Calcula el ${rate}% de ${fmt(net)} = ${fmt(vat)}.`,
      `Total con IVA (×${fmt(multiplier)}): ${fmt(net)} + ${fmt(vat)} = ${fmt(gross)}.`,
    ],
  };
}

export function calcVatInverse(
  gross: number,
  rate = 21
): {
  net: number;
  vat: number;
  shortcutSteps: string[];
} {
  const divisor = 1 + rate / 100;
  const net = round2(gross / divisor);
  const vat = round2(gross - net);

  return {
    net,
    vat,
    shortcutSteps: [
      `¡Cuidado con la trampa! Restar ${rate}% al total da un valor erróneo porque el IVA se sumó sobre la base menor.`,
      `Divide el importe final entre ${fmt(divisor)}: ${fmt(gross)} ÷ ${fmt(divisor)} = ${fmt(net)} (base neta).`,
      `El IVA incluido es la diferencia: ${fmt(gross)} − ${fmt(net)} = ${fmt(vat)}.`,
    ],
  };
}

export function calcRuleOf72(annualRatePct: number): {
  exactYears: number;
  rule72Years: number;
  diffYears: number;
  shortcutSteps: string[];
} {
  const safeRate = Math.max(0.1, annualRatePct);
  const rule72Years = round2(72 / safeRate);
  const exactYears = round2(Math.log(2) / Math.log(1 + safeRate / 100));
  const diffYears = round2(Math.abs(rule72Years - exactYears));

  return {
    exactYears,
    rule72Years,
    diffYears,
    shortcutSteps: [
      `Regla rápida del 72: 72 ÷ ${fmt(safeRate)} = ${fmt(rule72Years)} años para duplicar tu capital.`,
      `Cálculo logarítmico exacto: ln(2) ÷ ln(1 + ${fmt(safeRate)}/100) = ${fmt(exactYears)} años.`,
      `Margen de error de la regla mental: solo ${fmt(diffYears)} años.`,
    ],
  };
}

export function calcCompoundGrowth(
  principal: number,
  annualRatePct: number,
  years: number
): {
  finalAmount: number;
  totalGain: number;
  points: Array<{ year: number; compound: number; simple: number }>;
  shortcutSteps: string[];
} {
  const safeYears = Math.max(0, Math.round(years));
  const r = annualRatePct / 100;
  const points: Array<{ year: number; compound: number; simple: number }> = [];

  for (let y = 0; y <= safeYears; y++) {
    points.push({
      year: y,
      compound: round2(principal * Math.pow(1 + r, y)),
      simple: round2(principal * (1 + r * y)),
    });
  }

  const finalAmount = points[points.length - 1].compound;
  const finalSimple = points[points.length - 1].simple;
  const totalGain = round2(finalAmount - principal);
  const extraFromCompound = round2(finalAmount - finalSimple);

  return {
    finalAmount,
    totalGain,
    points,
    shortcutSteps: [
      `Capital inicial: ${fmt(principal)} al ${fmt(annualRatePct)}% anual durante ${safeYears} año(s).`,
      `Interés simple daría ${fmt(finalSimple)}, pero al reinvertir intereses ganas ${fmt(extraFromCompound)} extra.`,
      `Monto final compuesto: ${fmt(principal)} × (1 + ${fmt(r)})^${safeYears} = ${fmt(finalAmount)}.`,
      `Ganancia total acumulada: ${fmt(totalGain)}.`,
    ],
  };
}

export function calcTripMetrics(
  distanceKm: number,
  speedKmh: number,
  consumptionLPer100 = 6.5,
  pricePerL = 1.65
): {
  hours: number;
  minutes: number;
  formattedDuration: string;
  litersNeeded: number;
  fuelCost: number;
  shortcutSteps: string[];
} {
  const safeSpeed = Math.max(1, speedKmh);
  const totalMinutes = Math.round((distanceKm / safeSpeed) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const formattedDuration =
    hours === 0
      ? `${minutes} min`
      : minutes === 0
      ? `${hours} h`
      : `${hours} h ${minutes} min`;

  const litersNeeded = round2((distanceKm / 100) * consumptionLPer100);
  const fuelCost = round2(litersNeeded * pricePerL);

  return {
    hours,
    minutes,
    formattedDuration,
    litersNeeded,
    fuelCost,
    shortcutSteps: [
      `Duración: ${fmt(distanceKm)} km ÷ ${fmt(safeSpeed)} km/h = ${fmt(round2(distanceKm / safeSpeed))} h (${formattedDuration}).`,
      `Combustible: ${fmt(round2(distanceKm / 100))} tramos de 100 km × ${fmt(consumptionLPer100)} L = ${fmt(litersNeeded)} L.`,
      `Coste estimado: ${fmt(litersNeeded)} L × ${fmt(pricePerL)} /L = ${fmt(fuelCost)}.`,
    ],
  };
}

export function calcRecipeScale(
  originalServings: number,
  targetServings: number,
  ingredients: Array<{ name: string; amount: number; unit: string }>
): {
  factor: number;
  scaled: Array<{ name: string; original: number; amount: number; unit: string }>;
  shortcutSteps: string[];
} {
  const safeOrig = Math.max(1, originalServings);
  const factor = round2(targetServings / safeOrig);
  const scaled = ingredients.map((item) => ({
    name: item.name,
    original: item.amount,
    amount: round2(item.amount * factor),
    unit: item.unit,
  }));

  const factorTip =
    factor === 1.5
      ? 'es sumar a cada ingrediente su propia mitad'
      : factor === 2
      ? 'es simplemente doblar cada ingrediente'
      : factor === 0.5
      ? 'es partir cada ingrediente por la mitad'
      : `es multiplicar cada cantidad por ${fmt(factor)}`;

  return {
    factor,
    scaled,
    shortcutSteps: [
      `Factor de escala: ${targetServings} ÷ ${safeOrig} = ×${fmt(factor)}.`,
      `Atajo mental: multiplicar por ${fmt(factor)} ${factorTip}.`,
      `Aplica ese mismo factor a los ${ingredients.length} ingredientes para conservar el sabor exacto.`,
    ],
  };
}

let everydaySeq = 0;

function makeId(prefix: string): string {
  everydaySeq++;
  const nonce = Math.floor(randomUnit() * 1e6).toString(36);
  return `${prefix}-${everydaySeq}-${nonce}`;
}

function buildDiscountChallenge(variant: 0 | 1): EverydayChallenge {
  if (variant === 0) {
    const items = ['chaqueta', 'mochila', 'zapatilla', 'lámpara', 'cafetera', 'silla'];
    const item = pickRandom(items);
    const price = pickRandom([80, 100, 120, 150, 200, 250, 300]);
    const d1 = pickRandom([10, 20, 25, 30, 40]);
    const d2 = pickRandom([10, 15, 20, 25]);
    const calc = calcSequentialDiscount(price, d1, d2);
    return {
      id: makeId('disc'),
      category: 'discounts',
      prompt: `Una ${item} cuesta ${fmt(price)} € y tiene un ${d1}% de descuento más un ${d2}% extra en caja. ¿Cuál es el precio final?`,
      hint: `Aplica primero el ${d1}% y luego el ${d2}% sobre lo que queda.`,
      shortcutExplanation: calc.shortcutSteps.join(' '),
      answer: calc.finalPrice,
      unit: '€',
      tolerance: 0.15,
    };
  }

  const products = [
    { name: 'café', smallG: 250, largeG: 500, multS: 4, multL: 2 },
    { name: 'arroz', smallG: 500, largeG: 1000, multS: 2, multL: 1 },
    { name: 'pasta', smallG: 250, largeG: 1000, multS: 4, multL: 1 },
    { name: 'avena', smallG: 200, largeG: 500, multS: 5, multL: 2 },
  ];
  const prod = pickRandom(products);
  const targetKgA = randomInt(8, 22);
  let targetKgB = targetKgA + pickRandom([-3, -2, -1, 1, 2, 3, 4]);
  if (targetKgB < 4) targetKgB = targetKgA + 2;
  const priceA = round2(targetKgA / prod.multS);
  const priceB = round2(targetKgB / prod.multL);
  const res = calcUnitPrice(priceA, prod.smallG, priceB, prod.largeG);
  const cheapest = Math.min(res.pricePerKgA, res.pricePerKgB);

  return {
    id: makeId('disc'),
    category: 'discounts',
    prompt: `Un paquete de ${prod.name} de ${prod.smallG} g cuesta ${fmt(priceA)} € y uno de ${prod.largeG} g cuesta ${fmt(priceB)} €. ¿Cuántos euros por kilo cuesta el más barato?`,
    hint: `Normaliza ambos a 1 kg: ×${prod.multS} el de ${prod.smallG} g y ×${prod.multL} el de ${prod.largeG} g.`,
    shortcutExplanation: res.shortcutSteps.join(' '),
    answer: cheapest,
    unit: '€/kg',
    tolerance: 0.15,
  };
}

function buildTipChallenge(variant: 0 | 1): EverydayChallenge {
  if (variant === 0) {
    const bill = pickRandom([40, 50, 60, 70, 80, 90, 110, 120, 140, 160, 180, 220]);
    const tipPct = pickRandom([10, 15, 20]);
    const res = calcTipSplit(bill, tipPct, 1);
    return {
      id: makeId('tip'),
      category: 'tips',
      prompt: `La cuenta de una cena es ${fmt(bill)} € y queréis dejar un ${tipPct}% de propina. ¿Cuántos euros es la propina?`,
      hint:
        tipPct === 10
          ? 'Corre la coma decimal un lugar a la izquierda.'
          : tipPct === 15
          ? 'Calcula el 10% y súmale su mitad (5%).'
          : 'Calcula el 10% y dóblalo.',
      shortcutExplanation: res.shortcutSteps.slice(0, 2).join(' '),
      answer: res.tipAmount,
      unit: '€',
      tolerance: 0.15,
    };
  }

  const people = pickRandom([2, 3, 4, 5, 6, 8]);
  const perPersonTarget = randomInt(14, 48);
  const bill = perPersonTarget * people;
  const res = calcTipSplit(bill, 0, people);
  return {
    id: makeId('tip'),
    category: 'tips',
    prompt: `Una cuenta con propina incluida suma ${fmt(bill)} € y se reparte por igual entre ${people} amigos. ¿Cuánto paga cada uno?`,
    hint:
      people === 5
        ? 'Para dividir entre 5, multiplica por 2 y divide entre 10.'
        : people === 4
        ? 'Divide entre 2 dos veces seguidas.'
        : `Divide ${fmt(bill)} entre ${people} en bloques cómodos.`,
    shortcutExplanation: res.shortcutSteps[3],
    answer: res.perPerson,
    unit: '€',
    tolerance: 0.15,
  };
}

function buildVatChallenge(variant: 0 | 1): EverydayChallenge {
  const rate = pickRandom([21, 10]);
  if (variant === 0) {
    const net = pickRandom([50, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600]);
    const res = calcVatForward(net, rate);
    return {
      id: makeId('vat'),
      category: 'vat',
      prompt: `Un servicio cuesta ${fmt(net)} € sin IVA. Con un ${rate}% de IVA, ¿cuál es el precio final?`,
      hint:
        rate === 21
          ? 'Calcula el 20% + 1% y súmalo al precio base.'
          : 'Calcula el 10% corriendo la coma un lugar y súmalo.',
      shortcutExplanation: res.shortcutSteps.join(' '),
      answer: res.gross,
      unit: '€',
      tolerance: 0.15,
    };
  }

  const net = pickRandom([50, 80, 100, 120, 150, 200, 250, 300, 400, 500]);
  const gross = round2(net * (1 + rate / 100));
  const res = calcVatInverse(gross, rate);
  return {
    id: makeId('vat'),
    category: 'vat',
    prompt: `Una factura con el ${rate}% de IVA incluido suma ${fmt(gross)} €. ¿Cuál era la base imponible sin IVA?`,
    hint: `No restes el ${rate}%: divide el total entre ${fmt(round2(1 + rate / 100))}.`,
    shortcutExplanation: res.shortcutSteps.join(' '),
    answer: net,
    unit: '€',
    tolerance: 0.2,
  };
}

function buildFinanceChallenge(variant: 0 | 1): EverydayChallenge {
  if (variant === 0) {
    const rate = pickRandom([2, 3, 4, 6, 8, 9, 12, 18]);
    const res = calcRuleOf72(rate);
    return {
      id: makeId('fin'),
      category: 'finance',
      prompt: `Según la regla del 72, ¿en cuántos años se duplicará un ahorro que rinde un ${rate}% anual?`,
      hint: 'Divide 72 entre el porcentaje de interés anual.',
      shortcutExplanation: res.shortcutSteps.join(' '),
      answer: res.rule72Years,
      unit: 'años',
      tolerance: 0.2,
    };
  }

  const principal = pickRandom([500, 1000, 1500, 2000, 3000, 5000]);
  const rate = pickRandom([5, 10, 20]);
  const years = 2;
  const res = calcCompoundGrowth(principal, rate, years);
  return {
    id: makeId('fin'),
    category: 'finance',
    prompt: `Inviertes ${fmt(principal)} € al ${rate}% anual compuesto durante ${years} años. ¿Cuánto dinero tendrás al final?`,
    hint: `Año 1: +${rate}% sobre ${fmt(principal)}. Año 2: +${rate}% sobre el nuevo total.`,
    shortcutExplanation: res.shortcutSteps.join(' '),
    answer: res.finalAmount,
    unit: '€',
    tolerance: 0.5,
  };
}

function buildTravelChallenge(variant: 0 | 1): EverydayChallenge {
  if (variant === 0) {
    const speed = pickRandom([60, 80, 90, 100, 120]);
    const minutesList = [30, 45, 60, 90, 120, 150, 180];
    const targetMinutes = pickRandom(minutesList);
    const distance = round2((speed * targetMinutes) / 60);
    const res = calcTripMetrics(distance, speed);
    return {
      id: makeId('trv'),
      category: 'travel',
      prompt: `Viajas ${fmt(distance)} km a una velocidad media constante de ${speed} km/h. ¿Cuántos minutos tardarás?`,
      hint:
        speed === 60
          ? 'A 60 km/h haces exactamente 1 km por minuto.'
          : speed === 120
          ? 'A 120 km/h haces 2 km por minuto.'
          : 'Calcula las horas (distancia ÷ velocidad) y multiplica por 60.',
      shortcutExplanation: res.shortcutSteps[0],
      answer: targetMinutes,
      unit: 'min',
      tolerance: 0.5,
    };
  }

  const consumption = pickRandom([5, 6, 7, 8]);
  const distance = pickRandom([150, 200, 250, 300, 350, 400, 450, 500, 600]);
  const res = calcTripMetrics(distance, 100, consumption);
  return {
    id: makeId('trv'),
    category: 'travel',
    prompt: `Tu coche gasta ${consumption} litros cada 100 km. Para un viaje de ${distance} km, ¿cuántos litros necesitas?`,
    hint: `Son ${fmt(distance / 100)} tramos de 100 km.`,
    shortcutExplanation: res.shortcutSteps[1],
    answer: res.litersNeeded,
    unit: 'L',
    tolerance: 0.2,
  };
}

function buildKitchenChallenge(variant: 0 | 1): EverydayChallenge {
  const ingredients = [
    { name: 'harina', unit: 'g' },
    { name: 'azúcar', unit: 'g' },
    { name: 'arroz', unit: 'g' },
    { name: 'leche', unit: 'ml' },
    { name: 'caldo', unit: 'ml' },
  ];
  const ing = pickRandom(ingredients);

  if (variant === 0) {
    const pairs: Array<[number, number]> = [
      [4, 6],
      [4, 10],
      [2, 5],
      [6, 9],
      [4, 8],
    ];
    const [orig, target] = pickRandom(pairs);
    const amount = orig * randomInt(3, 12) * 10;
    const res = calcRecipeScale(orig, target, [{ name: ing.name, amount, unit: ing.unit }]);
    return {
      id: makeId('kit'),
      category: 'kitchen',
      prompt: `Una receta para ${orig} personas usa ${amount} ${ing.unit} de ${ing.name}. ¿Cuánto necesitas para ${target} personas?`,
      hint: `Multiplica por el factor ${fmt(res.factor)}.`,
      shortcutExplanation: res.shortcutSteps.join(' '),
      answer: res.scaled[0].amount,
      unit: ing.unit,
      tolerance: 0.5,
    };
  }

  const pairs: Array<[number, number]> = [
    [8, 4],
    [6, 3],
    [10, 5],
    [8, 6],
    [12, 4],
  ];
  const [orig, target] = pickRandom(pairs);
  const amount = orig * randomInt(3, 10) * 10;
  const res = calcRecipeScale(orig, target, [{ name: ing.name, amount, unit: ing.unit }]);
  return {
    id: makeId('kit'),
    category: 'kitchen',
    prompt: `Una receta para ${orig} personas requiere ${amount} ${ing.unit} de ${ing.name}. ¿Cuánto usarás para ${target} personas?`,
    hint: `Escala por el factor ${target}/${orig} = ${fmt(res.factor)}.`,
    shortcutExplanation: res.shortcutSteps.join(' '),
    answer: res.scaled[0].amount,
    unit: ing.unit,
    tolerance: 0.5,
  };
}

/**
 * 100% procedural y aleatorio en cada llamada.
 */
export function generateEverydayChallenges(count = 12): EverydayChallenge[] {
  const builders: Array<(variant: 0 | 1) => EverydayChallenge> = [
    buildDiscountChallenge,
    buildTipChallenge,
    buildVatChallenge,
    buildFinanceChallenge,
    buildTravelChallenge,
    buildKitchenChallenge,
  ];

  const total = Math.max(1, Math.round(count));
  const challenges: EverydayChallenge[] = [];

  for (let i = 0; i < total; i++) {
    const builder = builders[i % builders.length];
    const variant: 0 | 1 = Math.floor(i / builders.length) % 2 === 0 ? 0 : 1;
    challenges.push(builder(variant));
  }

  return challenges;
}
