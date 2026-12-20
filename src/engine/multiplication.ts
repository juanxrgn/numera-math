import type {
  AreaCell,
  AreaModelData,
  CrosswisePair,
  CrosswiseVedicData,
  DiffSquaresData,
  Difficulty,
  HalvingDoublingData,
  HalvingDoublingStage,
  JapaneseDigitGroup,
  JapaneseLinesData,
  JapaneseZone,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  NearBaseCrossData,
  TraceStep,
  TrachtenbergDigitStep,
  TrachtenbergNeighborData,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function decomposePlaceValues(n: number): number[] {
  const abs = Math.abs(Math.round(n));
  if (abs === 0) return [0];
  const digits = String(abs).split('').map(Number);
  const parts: number[] = [];
  for (let i = 0; i < digits.length; i++) {
    const val = digits[i] * Math.pow(10, digits.length - 1 - i);
    if (val > 0) parts.push(val);
  }
  return parts.length > 0 ? parts : [0];
}

/* ============================================================================
 * 1. Modelo de Área (Caja de Descartes)
 * ========================================================================== */
function solveAreaModel(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const total = a * b;

  const rows = decomposePlaceValues(a);
  const cols = decomposePlaceValues(b);

  const cells: AreaCell[] = [];
  let stepIndex = 1;
  rows.forEach((rowVal, rowIndex) => {
    cols.forEach((colVal, colIndex) => {
      cells.push({
        rowIndex,
        colIndex,
        rowVal,
        colVal,
        product: rowVal * colVal,
        stepIndex: stepIndex++,
      });
    });
  });

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Divide el rectángulo en habitaciones',
      narration: `Imagina un rectángulo de lados ${a} y ${b}. Al partir cada lado en sus valores posicionales (${rows.join(' + ')}) y (${cols.join(' + ')}), solo multiplicamos números con ceros.`,
      expression: `(${rows.join(' + ')}) × (${cols.join(' + ')})`,
      runningValue: 0,
      highlightKey: 'intro',
      visualData: { rows, cols },
    },
  ];

  let running = 0;
  cells.forEach((cell) => {
    running += cell.product;
    steps.push({
      index: cell.stepIndex,
      title: `Área ${cell.rowVal} × ${cell.colVal}`,
      narration: `Multiplicamos el lado ${cell.rowVal} por ${cell.colVal}: obtenemos ${cell.product}. El área acumulada es ${running}.`,
      expression: `${cell.rowVal} × ${cell.colVal} = ${cell.product}`,
      runningValue: running,
      highlightKey: `cell-${cell.rowIndex}-${cell.colIndex}`,
      visualData: { rowIndex: cell.rowIndex, colIndex: cell.colIndex, product: cell.product },
    });
  });

  steps.push({
    index: cells.length + 1,
    title: 'Suma todas las áreas parciales',
    narration: `Sumamos cada celda: ${cells.map((c) => c.product).join(' + ')} = ${total}.`,
    expression: `${cells.map((c) => c.product).join(' + ')} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: AreaModelData = {
    kind: 'area-model',
    a,
    b,
    rows,
    cols,
    cells,
    total,
  };

  return {
    methodId: 'mul-area-model',
    visualizer: 'area-model',
    inputs: { a, b },
    problemText: `${a} × ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    steps,
    visual,
    visualSummary: {
      cellCount: cells.length,
      rows,
      cols,
      total,
    },
  };
}

/* ============================================================================
 * 2. Multiplicación Japonesa por Líneas
 * ========================================================================== */
function solveJapaneseLines(inputs: MethodInputs): MethodTrace {
  const a = Math.max(0, Math.round(inputs.a));
  const b = Math.max(0, Math.round(inputs.b));
  const total = a * b;

  const rawA = String(a).split('').map(Number);
  const rawB = String(b).split('').map(Number);

  const digitsA: JapaneseDigitGroup[] = rawA.map((digit, i) => ({
    digit,
    placeIndex: rawA.length - 1 - i,
  }));
  const digitsB: JapaneseDigitGroup[] = rawB.map((digit, i) => ({
    digit,
    placeIndex: rawB.length - 1 - i,
  }));

  const zoneCount = rawA.length + rawB.length - 1;
  const rawCounts = new Array<number>(zoneCount).fill(0);

  for (let i = 0; i < rawA.length; i++) {
    for (let j = 0; j < rawB.length; j++) {
      rawCounts[i + j] += rawA[i] * rawB[j];
    }
  }

  // Propagate carries from right (units) to left (highest order)
  const zones: JapaneseZone[] = new Array<JapaneseZone>(zoneCount);
  let carry = 0;
  let stepCounter = 1;
  for (let z = zoneCount - 1; z >= 0; z--) {
    const placePower = Math.pow(10, zoneCount - 1 - z);
    const count = rawCounts[z];
    const carryIn = carry;
    const subtotal = count + carryIn;
    const digitOut = subtotal % 10;
    const carryOut = Math.floor(subtotal / 10);
    zones[z] = {
      zoneIndex: z,
      placePower,
      count,
      carryIn,
      subtotal,
      digitOut,
      carryOut,
      stepIndex: stepCounter++,
    };
    carry = carryOut;
  }

  const hasZero = rawA.includes(0) || rawB.includes(0);

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Traza los haces de líneas paralelas',
      narration: hasZero
        ? `Dibujamos grupos de líneas según cada cifra de ${a} (${rawA.join(', ')}) y los cruzamos con ${b} (${rawB.join(', ')}). El cero se dibuja como línea discontinua que aporta 0 intersecciones.`
        : `Dibujamos haces paralelos para ${a} (${rawA.join(', ')}) cruzados en diagonal con los haces de ${b} (${rawB.join(', ')}). Cada cruce es un punto que contamos por zonas.`,
      expression: `${a} × ${b} → ${zoneCount} zonas diagonales`,
      runningValue: 0,
      highlightKey: 'intro',
      visualData: { zoneCount, hasZero },
    },
  ];

  // Steps from right to left (matching carry propagation)
  const orderedZones = [...zones].reverse();
  let builtDigits = '';
  orderedZones.forEach((zone) => {
    builtDigits = String(zone.digitOut) + builtDigits;
    const placeName =
      zone.placePower === 1
        ? 'unidades'
        : zone.placePower === 10
        ? 'decenas'
        : zone.placePower === 100
        ? 'centenas'
        : zone.placePower === 1000
        ? 'millares'
        : `orden 10^${Math.round(Math.log10(zone.placePower))}`;
    steps.push({
      index: zone.stepIndex,
      title: `Zona de ${placeName}: ${zone.count} cruces`,
      narration:
        zone.carryIn > 0
          ? `Contamos ${zone.count} intersecciones + ${zone.carryIn} que llevamos = ${zone.subtotal}. Escribimos ${zone.digitOut}${zone.carryOut > 0 ? ` y llevamos ${zone.carryOut}` : ''}.`
          : `Contamos ${zone.count} intersecciones. Escribimos ${zone.digitOut}${zone.carryOut > 0 ? ` y llevamos ${zone.carryOut}` : ''}.`,
      expression:
        zone.carryIn > 0
          ? `${zone.count} + ${zone.carryIn} = ${zone.subtotal} (queda ${zone.digitOut}${zone.carryOut > 0 ? `, lleva ${zone.carryOut}` : ''})`
          : `${zone.count} (queda ${zone.digitOut}${zone.carryOut > 0 ? `, lleva ${zone.carryOut}` : ''})`,
      runningValue: zone.zoneIndex === 0 && zone.carryOut > 0 ? `${zone.carryOut}${builtDigits}` : builtDigits,
      highlightKey: `zone-${zone.zoneIndex}`,
      visualData: { zoneIndex: zone.zoneIndex, count: zone.count, subtotal: zone.subtotal },
    });
  });

  steps.push({
    index: zoneCount + 1,
    title: 'Lee el número completo de izquierda a derecha',
    narration: `Al agrupar todas las zonas con sus llevadas, las intersecciones nos revelan exactamente ${total}.`,
    expression: `${a} × ${b} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: JapaneseLinesData = {
    kind: 'japanese-lines',
    a,
    b,
    digitsA,
    digitsB,
    zones,
    total,
  };

  return {
    methodId: 'mul-japanese-lines',
    visualizer: 'japanese-lines',
    inputs: { a, b },
    problemText: `${a} × ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: hasZero ? 'Incluye dígito 0: se representa con línea discontinua (0 cruces).' : undefined,
    steps,
    visual,
    visualSummary: {
      zoneCount,
      hasZero,
      total,
    },
  };
}

/* ============================================================================
 * 3. Doblar y Dividir a la Mitad
 * ========================================================================== */
function trailingTwos(n: number): number {
  if (n === 0) return 0;
  let k = 0;
  let t = Math.abs(n);
  while (t % 2 === 0) {
    k++;
    t /= 2;
  }
  return k;
}

function solveHalvingDoubling(inputs: MethodInputs): MethodTrace {
  const origA = Math.round(inputs.a);
  const origB = Math.round(inputs.b);
  const total = origA * origB;

  if (origA === 0 || origB === 0) {
    const visual: HalvingDoublingData = {
      kind: 'halving-doubling',
      stages: [
        {
          a: origA,
          b: origB,
          operationLabel: 'Multiplicar por 0 siempre da 0',
          product: 0,
          stepIndex: 0,
        },
      ],
      total: 0,
    };
    return {
      methodId: 'mul-halving-doubling',
      visualizer: 'halving-doubling',
      inputs: { a: origA, b: origB },
      problemText: `${origA} × ${origB}`,
      answer: 0,
      formattedAnswer: '0',
      steps: [
        {
          index: 0,
          title: 'Propiedad del cero',
          narration: 'Todo número multiplicado por cero tiene área cero.',
          expression: `${origA} × ${origB} = 0`,
          runningValue: 0,
          highlightKey: 'done',
          visualData: { total: 0 },
        },
      ],
      visual,
      visualSummary: { stages: 1, total: 0 },
    };
  }

  let curA = origA;
  let curB = origB;
  let extraSum = 0;
  let extraRemainderNote: string | undefined;
  let halveSide: 'a' | 'b';

  const steps: TraceStep[] = [];
  const stages: HalvingDoublingStage[] = [];

  // Choose initial side to halve
  const aEven = curA % 2 === 0;
  const bEven = curB % 2 === 0;

  if (aEven && bEven) {
    // Prefer halving the one whose partner ends in 5, otherwise more factors of 2
    if (curB % 5 === 0 && curA % 5 !== 0) halveSide = 'a';
    else if (curA % 5 === 0 && curB % 5 !== 0) halveSide = 'b';
    else halveSide = trailingTwos(curA) >= trailingTwos(curB) ? 'a' : 'b';
  } else if (aEven) {
    halveSide = 'a';
  } else if (bEven) {
    halveSide = 'b';
  } else {
    // Both odd! Adjust smaller factor by -1 so it becomes even and add one copy of the other factor
    halveSide = curA <= curB ? 'a' : 'b';
    if (curA === 1 || curB === 1) {
      stages.push({
        a: curA,
        b: curB,
        operationLabel: 'Multiplicación directa por 1',
        product: total,
        stepIndex: 0,
      });
      steps.push({
        index: 0,
        title: 'Identidad del 1',
        narration: `Uno de los factores ya es 1, así que el resultado es directamente ${total}.`,
        expression: `${origA} × ${origB} = ${total}`,
        runningValue: total,
        highlightKey: 'done',
        visualData: { total },
      });
      const visual: HalvingDoublingData = {
        kind: 'halving-doubling',
        stages,
        total,
      };
      return {
        methodId: 'mul-halving-doubling',
        visualizer: 'halving-doubling',
        inputs: { a: origA, b: origB },
        problemText: `${origA} × ${origB}`,
        answer: total,
        formattedAnswer: formatEs(total),
        steps,
        visual,
        visualSummary: { stages: 1, total },
      };
    }

    if (halveSide === 'a') {
      extraSum = curB;
      extraRemainderNote = `Ambos eran impares: separamos 1 grupo de ${curB} para trabajar con ${curA - 1} × ${curB} y al final sumamos +${curB}.`;
      curA = curA - 1;
    } else {
      extraSum = curA;
      extraRemainderNote = `Ambos eran impares: separamos 1 grupo de ${curA} para trabajar con ${curA} × ${curB - 1} y al final sumamos +${curA}.`;
      curB = curB - 1;
    }
  }

  stages.push({
    a: curA,
    b: curB,
    operationLabel: extraSum > 0 ? `Ajuste par (guardamos +${extraSum})` : 'Inicio',
    product: curA * curB,
    stepIndex: 0,
  });

  steps.push({
    index: 0,
    title: extraSum > 0 ? 'Ajusta un factor impar para poder dividir' : 'El área se mantiene constante',
    narration:
      extraSum > 0
        ? extraRemainderNote!
        : `Si partimos un lado del rectángulo por la mitad (÷2) y duplicamos el otro (×2), el área total NO cambia.`,
    expression: extraSum > 0 ? `${origA} × ${origB} = (${curA} × ${curB}) + ${extraSum}` : `${curA} × ${curB}`,
    runningValue: `${curA} × ${curB}`,
    highlightKey: 'stage-0',
    visualData: { a: curA, b: curB, extraSum },
  });

  let stageIdx = 1;
  while (stageIdx <= 10) {
    const valToHalve = halveSide === 'a' ? curA : curB;
    if (valToHalve <= 1 || valToHalve % 2 !== 0) break;

    if (halveSide === 'a') {
      curA = curA / 2;
      curB = curB * 2;
    } else {
      curB = curB / 2;
      curA = curA * 2;
    }

    const opLabel = halveSide === 'a' ? 'a ÷ 2  |  b × 2' : 'a × 2  |  b ÷ 2';
    stages.push({
      a: curA,
      b: curB,
      operationLabel: opLabel,
      product: curA * curB,
      stepIndex: stageIdx,
    });

    steps.push({
      index: stageIdx,
      title: `Paso ${stageIdx}: ${opLabel}`,
      narration: `Transformamos la multiplicación en ${curA} × ${curB}, que conserva exactamente el mismo valor (${curA * curB}).`,
      expression: `${curA} × ${curB} = ${curA * curB}`,
      runningValue: curA * curB,
      highlightKey: `stage-${stageIdx}`,
      visualData: { a: curA, b: curB, stageIndex: stageIdx },
    });

    stageIdx++;
  }

  const lastProduct = curA * curB;
  if (extraSum > 0) {
    steps.push({
      index: steps.length,
      title: 'Suma el grupo guardado',
      narration: `Por último añadimos el resto que separamos al inicio: ${lastProduct} + ${extraSum} = ${total}.`,
      expression: `${lastProduct} + ${extraSum} = ${total}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total, extraSum },
    });
  } else {
    steps.push({
      index: steps.length,
      title: 'Producto final exacto',
      narration: `Llegamos a una multiplicación directa (${curA} × ${curB}), cuyo resultado exacto es ${total}.`,
      expression: `${origA} × ${origB} = ${total}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total },
    });
  }

  const visual: HalvingDoublingData = {
    kind: 'halving-doubling',
    stages,
    extraRemainderNote,
    total,
  };

  return {
    methodId: 'mul-halving-doubling',
    visualizer: 'halving-doubling',
    inputs: { a: origA, b: origB },
    problemText: `${origA} × ${origB}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: extraRemainderNote,
    steps,
    visual,
    visualSummary: {
      stageCount: stages.length,
      extraSum,
      total,
    },
  };
}

/* ============================================================================
 * 4. Multiplicación Védica Cruzada (Urdhva Tiryagbhyam)
 * ========================================================================== */
function crosswiseStageLabel(k: number, n: number): string {
  if (n === 2) {
    if (k === 0) return 'Unidades (vertical derecha)';
    if (k === 1) return 'Decenas (en cruz)';
    return 'Centenas (vertical izquierda)';
  }
  if (n === 3) {
    if (k === 0) return 'Unidades (vertical derecha)';
    if (k === 1) return 'Decenas (cruz derecha)';
    if (k === 2) return 'Centenas (estrella triple)';
    if (k === 3) return 'Millares (cruz izquierda)';
    return 'Decenas de millar (vertical izquierda)';
  }
  return `Posición 10^${k}`;
}

function solveVedicCrosswise(inputs: MethodInputs): MethodTrace {
  const a = Math.max(0, Math.round(inputs.a));
  const b = Math.max(0, Math.round(inputs.b));
  const total = a * b;

  const strA = String(a);
  const strB = String(b);
  const n = Math.max(strA.length, strB.length, 2);

  const digitsA = strA.padStart(n, '0').split('').map(Number);
  const digitsB = strB.padStart(n, '0').split('').map(Number);

  const totalStages = 2 * n - 1;
  const stages: CrosswisePair[] = [];
  let carry = 0;

  for (let k = 0; k < totalStages; k++) {
    const links: Array<[number, number]> = [];
    const terms: string[] = [];
    let rawValue = 0;

    for (let ia = 0; ia < n; ia++) {
      const ib = k - ia;
      if (ib >= 0 && ib < n) {
        const da = digitsA[n - 1 - ia];
        const db = digitsB[n - 1 - ib];
        links.push([ia, ib]);
        terms.push(`${da}×${db}`);
        rawValue += da * db;
      }
    }

    const carryIn = carry;
    const combined = rawValue + carryIn;
    const digitOut = combined % 10;
    const carryOut = Math.floor(combined / 10);

    stages.push({
      label: crosswiseStageLabel(k, n),
      formula: carryIn > 0 ? `${terms.join(' + ')} + ${carryIn} (llevada)` : terms.join(' + '),
      rawValue,
      carryIn,
      combined,
      digitOut,
      carryOut,
      links,
      stepIndex: k + 1,
    });

    carry = carryOut;
  }

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Alinea las cifras en columnas iguales',
      narration: `El sutra Urdhva Tiryagbhyam ("vertical y cruzado") nos permite calcular ${a} × ${b} en una sola línea conectando pares de dígitos de derecha a izquierda.`,
      expression: `${digitsA.join(' ')} × ${digitsB.join(' ')}`,
      runningValue: '',
      highlightKey: 'intro',
      visualData: { digitsA, digitsB },
    },
  ];

  let built = '';
  stages.forEach((stage, idx) => {
    built = String(stage.digitOut) + built;
    const isLast = idx === stages.length - 1;
    steps.push({
      index: stage.stepIndex,
      title: stage.label,
      narration: `Multiplicamos y sumamos los pares conectados: ${stage.formula} = ${stage.combined}. ${
        isLast && stage.carryOut > 0
          ? `Escribimos el bloque completo ${stage.combined}.`
          : `Escribimos ${stage.digitOut}${stage.carryOut > 0 ? ` y llevamos ${stage.carryOut}` : ''}.`
      }`,
      expression: `${stage.formula} = ${stage.combined}`,
      runningValue: isLast && stage.carryOut > 0 ? `${stage.carryOut}${built}` : built,
      highlightKey: `stage-${idx}`,
      visualData: { stageIndex: idx, links: stage.links, digitOut: stage.digitOut, carryOut: stage.carryOut },
    });
  });

  steps.push({
    index: stages.length + 1,
    title: 'Producto final en una sola línea',
    narration: `Reuniendo las cifras de izquierda a derecha obtenemos exactamente ${total}.`,
    expression: `${a} × ${b} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: CrosswiseVedicData = {
    kind: 'crosswise-vedic',
    a,
    b,
    digitsA,
    digitsB,
    stages,
    total,
  };

  return {
    methodId: 'mul-vedic-crosswise',
    visualizer: 'crosswise-vedic',
    inputs: { a, b },
    problemText: `${a} × ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    steps,
    visual,
    visualSummary: {
      digitWidth: n,
      stageCount: stages.length,
      total,
    },
  };
}

/* ============================================================================
 * 5. Diferencia de Cuadrados Simétricos
 * ========================================================================== */
function solveDiffSquares(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const total = a * b;

  const isEvenSum = (a + b) % 2 === 0;

  let midpoint: number;
  let distance: number;
  let parityAdjustment: DiffSquaresData['parityAdjustment'] = undefined;

  if (isEvenSum) {
    midpoint = (a + b) / 2;
    distance = Math.abs(a - b) / 2;
  } else {
    // Choose adjustment that yields the friendliest midpoint (closest to multiple of 10)
    const minVal = Math.min(a, b);
    const maxVal = Math.max(a, b);
    const opt1Mid = (minVal + (maxVal - 1)) / 2;
    const opt2Mid = (minVal + 1 + maxVal) / 2;

    const scoreMid = (m: number) => (m % 100 === 0 ? 0 : m % 10 === 0 ? 1 : m % 5 === 0 ? 2 : 3);

    if (scoreMid(opt2Mid) < scoreMid(opt1Mid)) {
      const baseA = minVal + 1;
      const baseB = maxVal;
      midpoint = opt2Mid;
      distance = Math.abs(baseB - baseA) / 2;
      parityAdjustment = {
        baseA,
        baseB,
        addedTerm: -maxVal,
        label: `${minVal} × ${maxVal} = (${baseA} × ${baseB}) − ${maxVal}`,
      };
    } else {
      const baseA = minVal;
      const baseB = maxVal - 1;
      midpoint = opt1Mid;
      distance = Math.abs(baseB - baseA) / 2;
      parityAdjustment = {
        baseA,
        baseB,
        addedTerm: minVal,
        label: `${minVal} × ${maxVal} = (${baseA} × ${baseB}) + ${minVal}`,
      };
    }
  }

  const midpointSquare = midpoint * midpoint;
  const distanceSquare = distance * distance;
  const diffResult = midpointSquare - distanceSquare;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: isEvenSum ? 'Encuentra el punto medio exacto' : 'Ajusta la paridad al punto medio',
      narration: isEvenSum
        ? `Tanto ${a} como ${b} comparten la misma paridad. El centro exacto entre ellos es ${midpoint} y ambos están a una distancia de ${distance}.`
        : `${a} + ${b} es impar, así que ajustamos en 1 unidad para lograr simetría perfecta: ${parityAdjustment!.label}. El punto medio es ${midpoint} con distancia ${distance}.`,
      expression: isEvenSum
        ? `(${midpoint} − ${distance}) × (${midpoint} + ${distance})`
        : parityAdjustment!.label,
      runningValue: `m = ${midpoint}, d = ${distance}`,
      highlightKey: 'midpoint',
      visualData: { midpoint, distance, parityAdjustment },
    },
    {
      index: 1,
      title: 'Aplica la identidad m² − d²',
      narration: `El cuadrado del centro es ${midpoint}² = ${midpointSquare} y el pequeño cuadrado que recortamos es ${distance}² = ${distanceSquare}.`,
      expression: `${midpoint}² − ${distance}² = ${midpointSquare} − ${distanceSquare} = ${diffResult}`,
      runningValue: diffResult,
      highlightKey: 'squares',
      visualData: { midpointSquare, distanceSquare, diffResult },
    },
  ];

  if (parityAdjustment) {
    const sign = parityAdjustment.addedTerm >= 0 ? '+' : '−';
    steps.push({
      index: 2,
      title: 'Aplica el ajuste de paridad',
      narration: `Recuperamos el término que ajustamos al principio: ${diffResult} ${sign} ${Math.abs(parityAdjustment.addedTerm)} = ${total}.`,
      expression: `${diffResult} ${sign} ${Math.abs(parityAdjustment.addedTerm)} = ${total}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total, addedTerm: parityAdjustment.addedTerm },
    });
  } else {
    steps.push({
      index: 2,
      title: 'Resultado simétrico exacto',
      narration: `¡Así de elegante! ${a} × ${b} = ${total}.`,
      expression: `${a} × ${b} = ${total}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total },
    });
  }

  const visual: DiffSquaresData = {
    kind: 'diff-squares',
    a,
    b,
    midpoint,
    distance,
    midpointSquare,
    distanceSquare,
    parityAdjustment,
    total,
  };

  return {
    methodId: 'mul-diff-squares',
    visualizer: 'diff-squares',
    inputs: { a, b },
    problemText: `${a} × ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: parityAdjustment ? `Suma impar: ajuste aplicado (${parityAdjustment.label}).` : undefined,
    steps,
    visual,
    visualSummary: {
      midpoint,
      distance,
      hasParityAdjustment: Boolean(parityAdjustment),
      total,
    },
  };
}

/* ============================================================================
 * 6. Nikhilam Védico — Base Cercana (10, 100, 1000)
 * ========================================================================== */
function detectNearestBase(a: number, b: number): number {
  const candidates = [10, 100, 1000];
  let best = 100;
  let bestDist = Infinity;
  for (const base of candidates) {
    const dist = Math.abs(a - base) + Math.abs(b - base);
    if (dist < bestDist) {
      bestDist = dist;
      best = base;
    }
  }
  return best;
}

function solveNearBase(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const total = a * b;

  const base = detectNearestBase(a, b);
  const baseDigits = Math.round(Math.log10(base));
  const deficitA = a - base;
  const deficitB = b - base;
  const crossLeft = a + deficitB; // === b + deficitA
  const rightProduct = deficitA * deficitB;

  // Exact Euclidean division handles negative rightProduct (borrow) AND overflow (carry)!
  const carry = Math.floor(rightProduct / base);
  const remainder = rightProduct - carry * base; // always in [0, base - 1]
  const leftAdjusted = crossLeft + carry;
  const rightPadded = String(remainder).padStart(baseDigits, '0');

  const fmtSigned = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
  const needBorrow = rightProduct < 0;
  const needCarry = rightProduct >= base;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Detecta la base cercana: ${base}`,
      narration: `Tanto ${a} como ${b} están cerca de ${base}. Calculamos la desviación de cada uno respecto a la base: ${a} → ${fmtSigned(deficitA)} y ${b} → ${fmtSigned(deficitB)}.`,
      expression: `base = ${base}  |  d₁ = ${fmtSigned(deficitA)}, d₂ = ${fmtSigned(deficitB)}`,
      runningValue: `${fmtSigned(deficitA)} | ${fmtSigned(deficitB)}`,
      highlightKey: 'intro',
      visualData: { base, deficitA, deficitB },
    },
    {
      index: 1,
      title: 'Suma en cruz para la parte izquierda',
      narration: `En diagonal siempre da lo mismo: ${a} ${fmtSigned(deficitB)} = ${crossLeft} (y también ${b} ${fmtSigned(deficitA)} = ${crossLeft}). Esto representa ${crossLeft} × ${base} = ${crossLeft * base}.`,
      expression: `${a} ${fmtSigned(deficitB)} = ${crossLeft}`,
      runningValue: `${crossLeft} × ${base}`,
      highlightKey: 'cross',
      visualData: { crossLeft, base },
    },
    {
      index: 2,
      title: 'Multiplica las desviaciones (parte derecha)',
      narration: `Multiplicamos ambos desvíos: (${deficitA}) × (${deficitB}) = ${rightProduct}. La parte derecha debe ocupar exactamente ${baseDigits} cifra(s) (base ${base}).`,
      expression: `(${deficitA}) × (${deficitB}) = ${rightProduct}`,
      runningValue: `${crossLeft} | ${rightProduct}`,
      highlightKey: 'right',
      visualData: { rightProduct, baseDigits },
    },
  ];

  if (needBorrow || needCarry) {
    steps.push({
      index: 3,
      title: needBorrow ? 'Pide prestado a la parte izquierda' : 'Transfiere la llevada a la izquierda',
      narration: needBorrow
        ? `Como el producto derecho es negativo (${rightProduct}), ajustamos usando ${carry} grupo(s) de ${base}: la izquierda pasa de ${crossLeft} a ${leftAdjusted}, y la derecha queda en ${remainder} (escrito ${rightPadded}).`
        : `Como ${rightProduct} tiene más de ${baseDigits} cifra(s), enviamos +${carry} a la izquierda (${crossLeft} + ${carry} = ${leftAdjusted}) y dejamos ${rightPadded} a la derecha.`,
      expression: `${crossLeft} ${fmtSigned(carry)} = ${leftAdjusted}  |  ${rightPadded}`,
      runningValue: `${leftAdjusted}${rightPadded}`,
      highlightKey: 'adjust',
      visualData: { carry, leftAdjusted, rightPadded },
    });
  } else {
    steps.push({
      index: 3,
      title: `Rellena con ${baseDigits} cifra(s) exactas`,
      narration: `Como ${rightProduct} cabe perfectamente en ${baseDigits} dígito(s), lo escribimos como ${rightPadded} junto a ${leftAdjusted}.`,
      expression: `${leftAdjusted} | ${rightPadded}`,
      runningValue: `${leftAdjusted}${rightPadded}`,
      highlightKey: 'adjust',
      visualData: { carry: 0, leftAdjusted, rightPadded },
    });
  }

  steps.push({
    index: steps.length,
    title: 'Resultado exacto Nikhilam',
    narration: `Uniendo ambas mitades (${leftAdjusted} × ${base} + ${remainder}) obtenemos exactamente ${total}.`,
    expression: `${a} × ${b} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: NearBaseCrossData = {
    kind: 'near-base-cross',
    a,
    b,
    base,
    deficitA,
    deficitB,
    crossLeft,
    rightProduct,
    baseDigits,
    leftAdjusted,
    rightPadded,
    total,
  };

  return {
    methodId: 'mul-near-base',
    visualizer: 'near-base-cross',
    inputs: { a, b },
    problemText: `${a} × ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: needBorrow
      ? `Uno por debajo y otro por encima de ${base}: ajuste negativo aplicado (${carry}×${base}).`
      : needCarry
      ? `Producto derecho ≥ ${base}: llevada de +${carry} transferida a la izquierda.`
      : `Base ${base} exacta con ${baseDigits} cifra(s) a la derecha.`,
    steps,
    visual,
    visualSummary: {
      base,
      deficitA,
      deficitB,
      leftAdjusted,
      rightPadded,
      total,
    },
  };
}

/* ============================================================================
 * 7. Sistema Trachtenberg (×11, ×12, ×9, ×5)
 * ========================================================================== */
const TRACHTENBERG_ALLOWED = [11, 12, 9, 5] as const;

function normalizeTrachtenbergMultiplier(raw: number): 11 | 12 | 9 | 5 {
  const rounded = Math.round(raw);
  if (rounded === 11 || rounded === 12 || rounded === 9 || rounded === 5) {
    return rounded;
  }
  let closest: 11 | 12 | 9 | 5 = 11;
  let bestDiff = Infinity;
  for (const cand of TRACHTENBERG_ALLOWED) {
    const diff = Math.abs(rounded - cand);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = cand;
    }
  }
  return closest;
}

function getTrachtenbergSummary(m: 11 | 12 | 9 | 5): string {
  switch (m) {
    case 11:
      return 'Regla ×11: cada dígito + su vecino derecho.';
    case 12:
      return 'Regla ×12: el doble de cada dígito + su vecino derecho.';
    case 9:
      return 'Regla ×9: primer dígito (10−d), intermedios (9−d)+vecino, final (vecino−1).';
    case 5:
      return 'Regla ×5: mitad entera del vecino derecho (+5 si el dígito es impar).';
  }
}

function solveTrachtenberg(inputs: MethodInputs): MethodTrace {
  const a = Math.max(0, Math.round(inputs.a));
  const multiplier = normalizeTrachtenbergMultiplier(inputs.b);
  const total = a * multiplier;

  const digitsRaw = String(a).split('').map(Number);
  const paddedDigits = [0, ...digitsRaw];
  const ruleSummary = getTrachtenbergSummary(multiplier);

  const stepsData: TrachtenbergDigitStep[] = [];
  let carry = 0;

  if (a === 0) {
    stepsData.push({
      digitIndexFromRight: 0,
      currentDigit: 0,
      neighborDigit: 0,
      carryIn: 0,
      formula: '0',
      rawValue: 0,
      digitOut: 0,
      carryOut: 0,
      stepIndex: 1,
    });
  } else {
    const len = paddedDigits.length;
    for (let digitIndexFromRight = 0; digitIndexFromRight < len; digitIndexFromRight++) {
      const idx = len - 1 - digitIndexFromRight;
      const d = paddedDigits[idx];
      const v = idx < len - 1 ? paddedDigits[idx + 1] : 0;
      const carryIn = carry;

      let rawValue = 0;
      let formula = '';

      if (multiplier === 11) {
        rawValue = d + v;
        formula = digitIndexFromRight === 0 ? `${d}` : `${d} + ${v}`;
      } else if (multiplier === 12) {
        rawValue = 2 * d + v;
        formula = digitIndexFromRight === 0 ? `2×${d}` : `2×${d} + ${v}`;
      } else if (multiplier === 9) {
        if (digitIndexFromRight === 0) {
          rawValue = 10 - d;
          formula = `10 − ${d}`;
        } else if (digitIndexFromRight === len - 1) {
          rawValue = v - 1;
          formula = `${v} − 1`;
        } else {
          rawValue = 9 - d + v;
          formula = `(9 − ${d}) + ${v}`;
        }
      } else {
        // ×5
        const halfNeighbor = Math.floor(v / 2);
        const oddBonus = d % 2 === 1 ? 5 : 0;
        rawValue = halfNeighbor + oddBonus;
        formula =
          oddBonus > 0
            ? `⌊${v}/2⌋ + 5`
            : `⌊${v}/2⌋`;
      }

      const combined = rawValue + carryIn;
      const digitOut = combined % 10;
      const carryOut = Math.floor(combined / 10);

      stepsData.push({
        digitIndexFromRight,
        currentDigit: d,
        neighborDigit: v,
        carryIn,
        formula: carryIn > 0 ? `${formula} + ${carryIn}` : formula,
        rawValue,
        digitOut,
        carryOut,
        stepIndex: digitIndexFromRight + 1,
      });

      carry = carryOut;
    }
  }

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Añade un 0 guía delante de ${a}`,
      narration: `El método Trachtenberg multiplica por ${multiplier} sin usar tablas largas: solo miras cada cifra y su vecino de la derecha. ${ruleSummary}`,
      expression: `${paddedDigits.join(' ')} × ${multiplier}`,
      runningValue: ruleSummary,
      highlightKey: 'intro',
      visualData: { paddedDigits, multiplier },
    },
  ];

  let built = '';
  stepsData.forEach((st, idx) => {
    built = String(st.digitOut) + built;
    const isLast = idx === stepsData.length - 1;
    const combined = st.rawValue + st.carryIn;
    const displayRunning =
      isLast && st.carryOut > 0 ? `${st.carryOut}${built}` : built;
    steps.push({
      index: st.stepIndex,
      title: `Cifra ${st.currentDigit} (vecino ${st.neighborDigit})`,
      narration:
        st.carryIn > 0
          ? `Aplicamos ${st.formula} = ${combined}. Escribimos ${st.digitOut}${st.carryOut > 0 ? ` y llevamos ${st.carryOut}` : ''}.`
          : `Aplicamos ${st.formula} = ${combined}. Escribimos ${st.digitOut}${st.carryOut > 0 ? ` y llevamos ${st.carryOut}` : ''}.`,
      expression: `${st.formula} = ${combined} → cifra ${st.digitOut}`,
      runningValue: displayRunning.replace(/^0+(?=\d)/, ''),
      highlightKey: `digit-${idx}`,
      visualData: { stepIndex: idx, digitOut: st.digitOut, carryOut: st.carryOut },
    });
  });

  steps.push({
    index: stepsData.length + 1,
    title: 'Producto final Trachtenberg',
    narration: `Al leer las cifras obtenidas de izquierda a derecha conseguimos exactamente ${total}.`,
    expression: `${a} × ${multiplier} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: TrachtenbergNeighborData = {
    kind: 'trachtenberg-neighbor',
    multiplicand: a,
    multiplier,
    paddedDigits,
    steps: stepsData,
    ruleSummary,
    total,
  };

  return {
    methodId: 'mul-trachtenberg',
    visualizer: 'trachtenberg-neighbor',
    inputs: { a, b: multiplier },
    problemText: `${a} × ${multiplier}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: ruleSummary,
    steps,
    visual,
    visualSummary: {
      multiplier,
      stepCount: stepsData.length,
      total,
    },
  };
}

/* ============================================================================
 * Generadores
 * ========================================================================== */
function generateAreaModel(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [[number, number], [number, number]]> = {
    1: [[11, 29], [4, 9]],
    2: [[12, 49], [11, 29]],
    3: [[21, 89], [14, 59]],
    4: [[105, 299], [12, 45]],
    5: [[120, 499], [21, 99]],
  };
  const [[aMin, aMax], [bMin, bMax]] = ranges[difficulty];
  const a = randInt(aMin, aMax);
  const b = randInt(bMin, bMax);
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateJapaneseLines(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [11, 14],
    2: [12, 23],
    3: [13, 34],
    4: [21, 45],
    5: [24, 56],
  };
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  const b = randInt(min, max);
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateHalvingDoubling(difficulty: Difficulty) {
  const evens: Record<Difficulty, number[]> = {
    1: [4, 6, 8],
    2: [8, 12, 14, 16],
    3: [12, 16, 18, 24],
    4: [16, 24, 32, 36],
    5: [24, 32, 44, 48],
  };
  const fives: Record<Difficulty, number[]> = {
    1: [15, 25],
    2: [15, 25, 35],
    3: [25, 35, 45, 55],
    4: [35, 45, 65, 75],
    5: [45, 75, 85, 125],
  };
  let a = evens[difficulty][randInt(0, evens[difficulty].length - 1)];
  let b = fives[difficulty][randInt(0, fives[difficulty].length - 1)];
  if (Math.random() > 0.5) [a, b] = [b, a];
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateVedicCrosswise(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [11, 24],
    2: [14, 39],
    3: [23, 68],
    4: [42, 98],
    5: [104, 245],
  };
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  const b = randInt(min, max);
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateDiffSquares(difficulty: Difficulty) {
  const mids: Record<Difficulty, number[]> = {
    1: [10, 20],
    2: [20, 30, 40],
    3: [40, 50, 60, 70],
    4: [50, 70, 80, 90, 100],
    5: [100, 150, 200, 300],
  };
  const mid = mids[difficulty][randInt(0, mids[difficulty].length - 1)];
  const d = randInt(1, Math.min(8, Math.floor(mid / 3)));
  const a = mid - d;
  const b = mid + d;
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateNearBase(difficulty: Difficulty) {
  let base: number;
  let maxDef: number;
  if (difficulty === 1) {
    base = 10;
    maxDef = 3;
  } else if (difficulty === 2) {
    base = 100;
    maxDef = 6;
  } else if (difficulty === 3) {
    base = 100;
    maxDef = 12;
  } else if (difficulty === 4) {
    base = 100;
    maxDef = 18;
  } else {
    base = 1000;
    maxDef = 22;
  }

  const mixedSigns = difficulty >= 3 && Math.random() > 0.55;
  const dA = mixedSigns ? -randInt(1, maxDef) : (Math.random() > 0.4 ? -1 : 1) * randInt(1, maxDef);
  const dB = mixedSigns ? randInt(1, maxDef) : (dA < 0 ? -1 : 1) * randInt(1, maxDef);
  const a = base + dA;
  const b = base + dB;
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

function generateTrachtenberg(difficulty: Difficulty) {
  const multsByDiff: Record<Difficulty, Array<11 | 12 | 9 | 5>> = {
    1: [11, 5],
    2: [11, 12, 5],
    3: [11, 12, 9, 5],
    4: [12, 9, 11],
    5: [12, 9],
  };
  const ranges: Record<Difficulty, [number, number]> = {
    1: [12, 65],
    2: [24, 189],
    3: [123, 649],
    4: [345, 2489],
    5: [1234, 9876],
  };
  const mults = multsByDiff[difficulty];
  const b = mults[randInt(0, mults.length - 1)];
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  return { inputs: { a, b }, prompt: `${a} × ${b}`, answer: a * b };
}

export const MULTIPLICATION_METHODS: MathMethodDefinition[] = [
  {
    id: 'mul-area-model',
    pillar: 'multiplication',
    name: 'Modelo de Área (Caja de Descartes)',
    shortName: 'Área',
    tagline: 'Multiplica como un arquitecto dividiendo un rectángulo en zonas fáciles.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'area-model',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 1, max: 999, defaultValue: 34 },
      { key: 'b', label: 'Segundo factor', min: 1, max: 999, defaultValue: 26 },
    ],
    presets: [
      { label: '24 × 13', inputs: { a: 24, b: 13 } },
      { label: '34 × 26', inputs: { a: 34, b: 26 } },
      { label: '125 × 24', inputs: { a: 125, b: 24 } },
      { label: '205 × 34', inputs: { a: 205, b: 34 } },
    ],
    whenToUse: [
      'Cualquier multiplicación de 2×2 o 3×2 dígitos sin memorizar pasos raros.',
      'Cuando quieres entender de verdad qué significa la propiedad distributiva.',
      'Útil para estimar el tamaño real del resultado antes de terminar.',
    ],
    mentalTrigger: 'Parte cada número en decenas y unidades, multiplica cada par y suma las cuatro cajas.',
    schoolComparison: {
      schoolTitle: 'Multiplicación tradicional escalonada',
      schoolSteps: [
        'Multiplica 34 × 6 recordando llevadas.',
        'Pon un cero fantasma abajo.',
        'Multiplica 34 × 2 recordando llevadas.',
        'Suma las dos filas.',
      ],
      schoolCognitiveLoad: 'Ceguera posicional: cuesta visualizar por qué se deja un hueco a la derecha.',
      numeraAdvantage: 'Cuatro multiplicaciones elementales (600, 180, 80, 24) que ves como un plano geométrico.',
      mentalStepsSaved: 'Cero confusión de columnas ni ceros mágicos.',
    },
    solve: solveAreaModel,
    generateProblem: generateAreaModel,
  },
  {
    id: 'mul-japanese-lines',
    pillar: 'multiplication',
    name: 'Multiplicación Japonesa por Líneas',
    shortName: 'Líneas',
    tagline: 'Convierte la multiplicación en geometría: solo dibuja rectas y cuenta cruces.',
    difficulty: 2,
    everydayScore: 3,
    visualizer: 'japanese-lines',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 1, max: 99, defaultValue: 23 },
      { key: 'b', label: 'Segundo factor', min: 1, max: 99, defaultValue: 12 },
    ],
    presets: [
      { label: '23 × 12', inputs: { a: 23, b: 12 } },
      { label: '31 × 24', inputs: { a: 31, b: 24 } },
      { label: '30 × 24 (cero)', inputs: { a: 30, b: 24 } },
      { label: '14 × 13', inputs: { a: 14, b: 13 } },
    ],
    whenToUse: [
      'Cuando quieres una intuición puramente visual de cómo se multiplican las cifras.',
      'Ideal para aprender, enseñar a niños o comprobar productos pequeños de 2 dígitos.',
      'Cifras bajas (1, 2, 3, 4) donde las intersecciones se cuentan de un vistazo.',
    ],
    mentalTrigger: 'Cruza haces de líneas paralelas y agrupa los puntos en zonas diagonales.',
    schoolComparison: {
      schoolTitle: 'Algoritmo tradicional de tablas memorizadas',
      schoolSteps: [
        'Recita mentalmente 2 × 3, 2 × 2, 1 × 3, 1 × 2.',
        'Desplaza la segunda fila y suma.',
      ],
      schoolCognitiveLoad: 'Abstracto: no revela por qué las centenas salen de decenas × decenas.',
      numeraAdvantage: 'Muestra físicamente cada producto parcial como un racimo de intersecciones.',
      mentalStepsSaved: 'Convierte el cálculo en conteo espacial directo.',
    },
    solve: solveJapaneseLines,
    generateProblem: generateJapaneseLines,
  },
  {
    id: 'mul-halving-doubling',
    pillar: 'multiplication',
    name: 'Doblar y Dividir a la Mitad',
    shortName: 'Doblar / Mitad',
    tagline: 'Transforma un par incómodo en una multiplicación instantánea manteniendo el área.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'halving-doubling',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 1, max: 500, defaultValue: 16 },
      { key: 'b', label: 'Segundo factor', min: 1, max: 500, defaultValue: 35 },
    ],
    presets: [
      { label: '16 × 35', inputs: { a: 16, b: 35 } },
      { label: '18 × 25', inputs: { a: 18, b: 25 } },
      { label: '14 × 45', inputs: { a: 14, b: 45 } },
      { label: '15 × 17 (impares)', inputs: { a: 15, b: 17 } },
    ],
    whenToUse: [
      'Un factor es par (especialmente múltiplo de 4 u 8) y el otro termina en 5.',
      'Recetas, presupuestos o conteos de grupos donde dividir por 2 y doblar es inmediato.',
      'Cuando multiplicar por 25, 35, 45 o 125 se convierte en multiplicar por 100 o 70.',
    ],
    mentalTrigger: 'Si ves un número par junto a un 5 al final: ¡mitad a uno, doble al otro!',
    schoolComparison: {
      schoolTitle: 'Multiplicación estándar en dos filas',
      schoolSteps: [
        '16 × 5 = 80.',
        '16 × 30 = 480.',
        '480 + 80 = 560.',
      ],
      schoolCognitiveLoad: 'Necesitas guardar dos productos intermedios y sumarlos.',
      numeraAdvantage: '16 × 35 → 8 × 70 = 560. ¡En un solo latido!',
      mentalStepsSaved: 'De 3 operaciones a 1 tabla básica (8 × 7).',
    },
    solve: solveHalvingDoubling,
    generateProblem: generateHalvingDoubling,
  },
  {
    id: 'mul-vedic-crosswise',
    pillar: 'multiplication',
    name: 'Multiplicación Védica Cruzada',
    shortName: 'Védico Cruzado',
    tagline: 'Urdhva Tiryagbhyam: calcula cualquier producto en una sola línea.',
    difficulty: 3,
    everydayScore: 4,
    visualizer: 'crosswise-vedic',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 1, max: 999, defaultValue: 23 },
      { key: 'b', label: 'Segundo factor', min: 1, max: 999, defaultValue: 45 },
    ],
    presets: [
      { label: '23 × 45', inputs: { a: 23, b: 45 } },
      { label: '32 × 14', inputs: { a: 32, b: 14 } },
      { label: '123 × 214', inputs: { a: 123, b: 214 } },
      { label: '64 × 27', inputs: { a: 64, b: 27 } },
    ],
    whenToUse: [
      'Cualquier multiplicación de 2×2 o 3×3 cuando quieres escribir la respuesta directa en una línea.',
      'No depende de ningún truco especial: funciona siempre para todos los números.',
      'Entrena potentemente la memoria de trabajo y la precisión mental.',
    ],
    mentalTrigger: 'Vertical derecha → en cruz → vertical izquierda (y estrella triple en 3×3).',
    schoolComparison: {
      schoolTitle: 'Filas escalonadas con sumas finales',
      schoolSteps: [
        'Escribe la primera fila completa (23 × 5 = 115).',
        'Escribe la segunda fila desplazada (23 × 40 = 920).',
        'Suma ambas filas columna a columna.',
      ],
      schoolCognitiveLoad: 'Mucho espacio escrito y necesidad de mantener filas alineadas.',
      numeraAdvantage: 'Produces cada dígito de la respuesta sobre la marcha en una sola línea.',
      mentalStepsSaved: 'Elimina las filas intermedias por completo.',
    },
    solve: solveVedicCrosswise,
    generateProblem: generateVedicCrosswise,
  },
  {
    id: 'mul-diff-squares',
    pillar: 'multiplication',
    name: 'Diferencia de Cuadrados Simétricos',
    shortName: 'm² − d²',
    tagline: 'Convierte dos números equidistantes de un centro redondo en una resta mágica.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'diff-squares',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 1, max: 999, defaultValue: 38 },
      { key: 'b', label: 'Segundo factor', min: 1, max: 999, defaultValue: 42 },
    ],
    presets: [
      { label: '38 × 42', inputs: { a: 38, b: 42 } },
      { label: '19 × 21', inputs: { a: 19, b: 21 } },
      { label: '47 × 53', inputs: { a: 47, b: 53 } },
      { label: '38 × 43 (impar)', inputs: { a: 38, b: 43 } },
    ],
    whenToUse: [
      'Dos números simétricos alrededor de una decena o centena (ej. 38×42 alrededor de 40).',
      'Multiplicaciones cercanas al mismo valor (diferencia par pequeña: 2, 4, 6, 8...).',
      'Cuando ya dominas los cuadrados de los números redondos (20², 30², 40², 50²...).',
    ],
    mentalTrigger: 'Si ambos están a la misma distancia d de un número redondo m: ¡m² − d²!',
    schoolComparison: {
      schoolTitle: 'Multiplicación estándar de 2×2 cifras',
      schoolSteps: [
        '38 × 2 = 76.',
        '38 × 40 = 1520.',
        '1520 + 76 = 1596.',
      ],
      schoolCognitiveLoad: 'Cálculo tedioso sin aprovechar la simetría obvia.',
      numeraAdvantage: '40² − 2² = 1600 − 4 = 1596. ¡Parece magia!',
      mentalStepsSaved: 'De 3 cálculos pesados a una resta trivial.',
    },
    solve: solveDiffSquares,
    generateProblem: generateDiffSquares,
  },
  {
    id: 'mul-near-base',
    pillar: 'multiplication',
    name: 'Nikhilam Védico (Base 10/100/1000)',
    shortName: 'Nikhilam',
    tagline: 'Multiplica números cerca de 100 o 1000 restando en cruz sus desvíos.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'near-base-cross',
    inputSpecs: [
      { key: 'a', label: 'Primer factor', min: 2, max: 1200, defaultValue: 98 },
      { key: 'b', label: 'Segundo factor', min: 2, max: 1200, defaultValue: 97 },
    ],
    presets: [
      { label: '98 × 97', inputs: { a: 98, b: 97 } },
      { label: '104 × 107', inputs: { a: 104, b: 107 } },
      { label: '96 × 104 (mixto)', inputs: { a: 96, b: 104 } },
      { label: '996 × 992', inputs: { a: 996, b: 992 } },
      { label: '88 × 89 (llevada)', inputs: { a: 88, b: 89 } },
    ],
    whenToUse: [
      'Ambos factores están muy cerca de 10, 100 o 1000 (por debajo, por encima o uno de cada lado).',
      'Por ejemplo: 97×94, 103×108, 995×998 o 96×105.',
      'Te da un resultado de 4 o 6 cifras en dos cálculos de un solo dígito.',
    ],
    mentalTrigger: 'Mide cuánto falta o sobra respecto a 100/1000: suma en cruz y multiplica los desvíos.',
    schoolComparison: {
      schoolTitle: 'Multiplicación estándar de 2 o 3 cifras',
      schoolSteps: [
        'Multiplica 98 × 7 = 686.',
        'Multiplica 98 × 90 = 8820.',
        'Suma 8820 + 686 = 9506.',
      ],
      schoolCognitiveLoad: 'Pesada e ineficiente cuando ambos números están pegados a 100 o 1000.',
      numeraAdvantage: '−2 y −3 respecto a 100 → 98−3 = 95 y (−2)(−3) = 06 → 9506.',
      mentalStepsSaved: 'De 3 líneas largas a 1 cruce de un segundo.',
    },
    solve: solveNearBase,
    generateProblem: generateNearBase,
  },
  {
    id: 'mul-trachtenberg',
    pillar: 'multiplication',
    name: 'Sistema Trachtenberg (×11, ×12, ×9, ×5)',
    shortName: 'Trachtenberg',
    tagline: 'Lee cada cifra mirando únicamente a su vecino derecho, sin tablas.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'trachtenberg-neighbor',
    inputSpecs: [
      { key: 'a', label: 'Número a multiplicar', min: 12, max: 9999, defaultValue: 342 },
      {
        key: 'b',
        label: 'Multiplicador',
        min: 5,
        max: 12,
        step: 1,
        defaultValue: 11,
        options: [
          { value: 11, label: '×11' },
          { value: 12, label: '×12' },
          { value: 9, label: '×9' },
          { value: 5, label: '×5' },
        ],
      },
    ],
    presets: [
      { label: '342 × 11', inputs: { a: 342, b: 11 } },
      { label: '342 × 12', inputs: { a: 342, b: 12 } },
      { label: '5432 × 9', inputs: { a: 5432, b: 9 } },
      { label: '789 × 5', inputs: { a: 789, b: 5 } },
    ],
    whenToUse: [
      'Siempre que multipliques cualquier número largo por 11, 12, 9 o 5.',
      'Ideal para escribir la respuesta dígito a dígito de derecha a izquierda en una sola línea.',
      'Convierte productos de 4 cifras en simples sumas con el vecino.',
    ],
    mentalTrigger: 'Pon un 0 imaginario delante y aplica la regla del vecino cifra a cifra.',
    schoolComparison: {
      schoolTitle: 'Multiplicación convencional por filas',
      schoolSteps: [
        'Para ×12: calcula dos filas (×2 y ×10) y súmalas.',
        'Para ×9: recita la tabla del 9 con múltiples llevadas.',
      ],
      schoolCognitiveLoad: 'Memorización repetitiva y múltiples llevadas cruzadas.',
      numeraAdvantage: 'En ×11 solo sumas cifra + vecino; en ×12 doblas la cifra y sumas el vecino.',
      mentalStepsSaved: 'Cero tablas pesadas y escritura directa en una línea.',
    },
    solve: solveTrachtenberg,
    generateProblem: generateTrachtenberg,
  },
];
