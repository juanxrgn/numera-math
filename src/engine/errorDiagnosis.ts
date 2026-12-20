import type {
  ErrorDiagnosis,
  MethodId,
  MethodInputs,
  MethodTrace,
  StepCheckpoint,
} from '../types/math';

const TIPS_AND_FORMULAS: Record<MethodId, { formulaCard: string; proTips: string[] }> = {
  'add-left-to-right': {
    formulaCard: 'a + b = (centenas) + (decenas) + (unidades)',
    proTips: [
      'Empieza siempre por el valor más grande: en 2 segundos ya conoces el orden de magnitud.',
      'Mantén solo un total acumulado en tu cabeza en vez de recordar llevadas sueltas.',
      'Di el total parcial en voz baja al ir bajando de centenas a decenas y unidades.',
    ],
  },
  'add-compensation': {
    formulaCard: 'a + b = (a + δ) + (b − δ)  ·  o (a + δ) + b − δ',
    proTips: [
      'Elige siempre redondear el número que esté más cerca de una decena o centena (terminado en 7, 8 o 9).',
      'Comprueba el signo final: si sumaste δ para redondear, al terminar debes restar δ.',
      'Ideal para precios reales como 19,95 + 14,50: suma 20 y resta 0,05.',
    ],
  },
  'add-chain-grouping': {
    formulaCard: 'a + b + c + d = (a + c) + (b + d) buscando múltiplos de 10 o 100',
    proTips: [
      'Escanea primero las últimas cifras: busca parejas que sumen 10 (1+9, 2+8, 3+7, 4+6, 5+5).',
      'Si las unidades suman 10 y las decenas suman 9, ¡tienes una pareja exacta de 100!',
      'Nunca sumes estrictamente en el orden en que aparecen si hay parejas amigables escondidas.',
    ],
  },
  'sub-shopkeeper': {
    formulaCard: 'a − b = salto₁ + salto₂ + …  (subiendo de b hasta a)',
    proTips: [
      'Piensa como un cajero dando cambio: sube primero a la siguiente decena, luego a la centena y al final a la meta.',
      'Sumar saltos pequeños hacia adelante produce muchos menos errores que restar con préstamos.',
      'Verifica sumando tu respuesta a b: debes volver exactamente a a.',
    ],
  },
  'sub-vedic-9-10': {
    formulaCard: '10ⁿ − b: todas las cifras de 9 y la última no nula de 10',
    proTips: [
      'Si el sustraendo termina en ceros, el "de 10" se aplica a la última cifra distinta de cero y los ceros se copian igual.',
      'Para 3000 − 462, resta 1 al primer dígito (3 → 2) y aplica la regla 9-9-10 a 462 → 2538.',
      'Rellena mentalmente con ceros a la izquierda cuando b tiene menos cifras que el minuendo.',
    ],
  },
  'sub-constant-diff': {
    formulaCard: 'a − b = (a + δ) − (b + δ)',
    proTips: [
      'Desplaza siempre ambos números la misma cantidad y en la misma dirección para que el sustraendo sea redondo.',
      '¡Trampa frecuente! No restes δ a uno y se lo sumes al otro: eso es para sumar, no para restar.',
      'En 842 − 397, sumar +3 a ambos lo transforma en 845 − 400 = 445 instantáneo.',
    ],
  },
  'mul-area-model': {
    formulaCard: 'a × b = Σ (parteᵢ de a) × (parteⱼ de b)',
    proTips: [
      'Descompón cada factor por valor posicional y suma primero las áreas más grandes (con más ceros).',
      'Comprueba que el número de celdas coincida con (cifras de a) × (cifras de b).',
      'Funciona también con números grandes y polinomios: es exactamente la propiedad distributiva visual.',
    ],
  },
  'mul-japanese-lines': {
    formulaCard: 'Intersecciones agrupadas por diagonales posicionales (10⁰, 10¹, 10²…)',
    proTips: [
      'Brilla cuando todas las cifras son pequeñas (0 a 4): apenas hay llevadas.',
      'No olvides las líneas en blanco (o punteadas) cuando una cifra es 0 para no desplazar columnas.',
      'Empieza a sumar las intersecciones desde la derecha llevando la decena a la diagonal siguiente.',
    ],
  },
  'mul-halving-doubling': {
    formulaCard: 'a × b = (a / 2) × (2b)  ·  si impar: a × b = ((a − 1)/2) × (2b) + b',
    proTips: [
      'Potentísimo al combinar un número par con uno acabado en 5, 25 o 75: enseguida aparecen ceros.',
      'Puedes aplicar la mitad y el doble varias veces seguidas (ej. 16 × 25 = 8 × 50 = 4 × 100 = 400).',
      'Si el factor a dividir es impar, aparta una copia del otro factor antes de seguir.',
    ],
  },
  'mul-vedic-crosswise': {
    formulaCard: 'AB × CD = (A·C) | (A·D + B·C) | (B·D) con llevadas de derecha a izquierda',
    proTips: [
      'Para 2 cifras memoriza el patrón I · X · I (vertical derecha, cruz central, vertical izquierda).',
      'Para 3 cifras el patrón es simétrico: I · X · ∗ · X · I.',
      'No mezcles llevadas: suma primero todos los productos de la diagonal y luego extrae la cifra de unidades.',
    ],
  },
  'mul-diff-squares': {
    formulaCard: '(m − d)(m + d) = m² − d²',
    proTips: [
      'Busca si los dos factores están igual de lejos de un número redondo (ej. 38 y 42 rodean a 40).',
      'Si la suma a + b es impar, ajusta un factor en 1, aplica m² − d² y suma/resta el otro factor al final.',
      'Conocer los cuadrados del 1 al 20 y los múltiplos de 10 convierte este método en telepatía.',
    ],
  },
  'mul-near-base': {
    formulaCard: '(B + d₁)(B + d₂) = B·(B + d₁ + d₂) + d₁·d₂',
    proTips: [
      'Vigila el número de cifras a la derecha: si B = 100 debe ocupar exactamente 2 cifras (rellena con 0 si hace falta).',
      'Si d₁ y d₂ tienen signos opuestos, d₁·d₂ es negativo: pide 1 unidad prestada de la parte izquierda (equivale a B).',
      'Comprueba que (a + d₂) sea igual a (b + d₁): es una verificación gratis en cruz.',
    ],
  },
  'mul-trachtenberg': {
    formulaCard: '×11: d + vecino · ×12: 2d + vecino · ×9: (9−d) + vecino · ×5: ⌊v/2⌋ + (5 si d impar)',
    proTips: [
      'Antepón siempre un 0 imaginario a la izquierda del número para capturar la última llevada.',
      'En ×9 la primera cifra (unidades) usa 10 − d en vez de 9 − d, y las siguientes 9 − d + vecino.',
      'En ×5 no importa el dígito grande, solo si es impar (+5) y la mitad entera del vecino derecho.',
    ],
  },
  'div-chunking': {
    formulaCard: 'D = q₁·d + q₂·d + … + resto   (0 ≤ resto < d)',
    proTips: [
      'Ten siempre calculados tres anclas mentales del divisor: 10×, 5× (mitad de 10×) y 2×.',
      'Si te sobra un resto mayor o igual que el divisor, simplemente saca otro bloque positivo.',
      'Para estimar el cociente exacto, verifica al final que q·d + r = D.',
    ],
  },
  'div-scaling': {
    formulaCard: 'a ÷ b = (k·a) ÷ (k·b)  ·  ÷5 = ×2÷10 · ÷25 = ×4÷100 · ÷125 = ×8÷1000',
    proTips: [
      'Memoriza los tres pares mágicos: 5↔2, 25↔4 y 125↔8 para convertir divisiones en comas decimales.',
      'Si a y b comparten un factor común (MCD), simplificar primero antes de dividir ahorra la mitad del trabajo.',
      'Recuerda aplicar el mismo factor k tanto al dividendo como al divisor.',
    ],
  },
  'div-casting-nines': {
    formulaCard: '(a × b) mod 9 ≡ (a mod 9 × b mod 9) mod 9',
    proTips: [
      'Para hallar el residuo mod 9 suma las cifras tachando cualquier 9 o pareja que sume 9 (como 4+5 o 2+7).',
      'Si el resultado mod 9 no coincide, tu multiplicación está 100% mal; si coincide, es muy probable que esté bien.',
      'Recuerda que un resultado de 9 equivale siempre a 0 en módulo 9.',
    ],
  },
  'frac-visual-butterfly': {
    formulaCard: 'a/b + c/d = (a·d + b·c) / (b·d)',
    proTips: [
      'Las dos alas se multiplican en diagonal y se suman arriba; las antenas se multiplican abajo.',
      'Al terminar, busca siempre simplificar dividiendo numerador y denominador entre su MCD.',
      'Si los denominadores tienen un m.c.m. evidente (ej. 4 y 8), puedes escalar solo una fracción.',
    ],
  },
  'pct-flip-chunks': {
    formulaCard: 'x% de y = y% de x  ·  arma con 50%, 25%, 10%, 5% y 1%',
    proTips: [
      'Antes de calcular, mira si darle la vuelta convierte el problema en algo trivial (ej. 18% de 50 = 50% de 18 = 9).',
      'El 10% mueve la coma 1 lugar a la izquierda; el 1% la mueve 2 lugares; el 5% es la mitad del 10%.',
      'El 15% de la cuenta de un restaurante siempre es 10% + la mitad de ese 10%.',
    ],
  },
  'pct-compound-change': {
    formulaCard: 'V_final = V₀ · (1 + r₁/100) · (1 + r₂/100)  ·  Δ_neto = r₁ + r₂ + (r₁·r₂)/100',
    proTips: [
      '¡Trampa clásica! +20% y luego −20% NO vuelve al inicio: da −4% porque el −20% actúa sobre 120.',
      'Si algo baja un p%, para recuperar el precio inicial necesitas subir p/(100−p) × 100%, siempre mayor que p%.',
      'Dos descuentos seguidos del 20% y 10% son un 28% real, no un 30%.',
    ],
  },
  'adv-squares-roots': {
    formulaCard: '(b ± d)² = b² ± 2bd + d²  ·  √(b² + r) ≈ b + r / (2b)',
    proTips: [
      'Terminados en 5: multiplica las decenas por su consecutivo y pega 25 (ej. 65² = 6×7 | 25 = 4225).',
      'Para calcular cuadrados cerca de 50 usa (50 ± d)² = (25 ± d)·100 + d².',
      'En raíces cuadradas no exactas, una sola corrección r/(2b) suele acercarte a menos de 0,05.',
    ],
  },
  'adv-cube-root': {
    formulaCard: '∛(miles | uds): decenas = mayor k con k³ ≤ miles · espejo 2↔8, 3↔7',
    proTips: [
      'Memoriza solo los 10 cubos del 1 al 10 y la pareja espejo: 2↔8 y 3↔7; los demás dígitos se mantienen igual.',
      'Separa siempre exactamente 3 cifras desde la derecha para aislar el bloque de los miles.',
      'Si el cubo no es exacto, aplica un paso de Newton-Raphson: x₁ = (2x₀ + N/x₀²) / 3.',
    ],
  },
  'alg-balance-equations': {
    formulaCard: 'ax + b = cx + d  ⇒  (a − c)x = d − b  ⇒  x = (d − b) / (a − c)',
    proTips: [
      'Retira primero las x del lado que tenga menos para evitar coeficientes negativos.',
      'Todo lo que quites o sumes en un platillo de la balanza debes hacerlo exactamente igual en el otro.',
      'Si a = c y b ≠ d la ecuación no tiene solución; si a = c y b = d tiene infinitas soluciones.',
    ],
  },
  'alg-gauss-series': {
    formulaCard: 'S = n · (a₁ + aₙ) / 2   con   aₙ = a₁ + (n − 1)·d',
    proTips: [
      'Empareja el primero con el último: todas las parejas simétricas suman exactamente igual.',
      'Para 1 + 2 + … + n memoriza n·(n+1)/2 (ej. hasta 100 da 50 × 101 = 5050).',
      '¡Ojo con el último término! El salto se suma (n − 1) veces, no n veces.',
    ],
  },
  'adv-doomsday-calendar': {
    formulaCard: 'Doomsday = (ancla_siglo + ⌊y/12⌋ + r + ⌊r/4⌋) mod 7  (r = y mod 12)',
    proTips: [
      'Anclas de siglo: 1800→Vie(5), 1900→Mié(3), 2000→Mar(2), 2100→Dom(0).',
      'Fechas Doomsday fáciles: 4/4, 6/6, 8/8, 10/10, 12/12, Pi (14/3) y "9 a 5 en 7/11".',
      'Solo enero y febrero cambian en años bisiestos (3/1→4/1 y 28/2→29/2).',
    ],
  },
  'adv-fermi-log': {
    formulaCard: '2¹⁰ ≈ 10³  ·  log₁₀(m·10ᵏ) = k + log₁₀(m)  (log2≈0,30 · log3≈0,48 · log5≈0,70)',
    proTips: [
      'Para potencias de 2 divide el exponente entre 10: 2²⁶ = 2⁶ × (2¹⁰)² ≈ 64 millones.',
      'Con solo log(2) = 0,301 y log(3) = 0,477 puedes derivar casi toda la tabla (log4=2·log2, log5=1−log2, log6=log2+log3).',
      'Los logaritmos convierten multiplicaciones gigantes en sumas muy pequeñas.',
    ],
  },
  'prob-bayes-visual': {
    formulaCard: 'P(A|+) = VP / (VP + FP)  sobre población natural de 1000',
    proTips: [
      'Nunca confundas sensibilidad P(+|A) con la probabilidad posterior P(A|+).',
      'Convierte siempre los porcentajes a conteos de personas reales sobre 1000 antes de dividir.',
      'Cuando la prevalencia es baja, incluso una especificidad del 95% genera muchos falsos positivos.',
    ],
  },
  'prob-combinatorics': {
    formulaCard: 'P(n, k) = n! / (n − k)!  ·  C(n, k) = P(n, k) / k! = Pascal[n][k]',
    proTips: [
      'Pregunta clave antes de operar: ¿el orden cambia el resultado? Si no cambia, divide entre k!.',
      'Aprovecha la simetría de Pascal: C(n, k) = C(n, n − k).',
      'Cada fila n del triángulo de Pascal suma exactamente 2ⁿ.',
    ],
  },
  'prob-expected-value': {
    formulaCard: 'E[X] = p·G − (1 − p)·P  ·  σ = (G + P)·√(p·(1 − p))',
    proTips: [
      'El valor esperado funciona como centro de masas: se inclina hacia el resultado con mayor peso.',
      'No confundas E[X] con el resultado más probable; es el promedio tras repetir muchas veces.',
      'Compara siempre E[X] contra la volatilidad σ para evaluar el riesgo real.',
    ],
  },
  'stat-distributions': {
    formulaCard: 'z = (x − μ) / σ  ·  68% (±1σ) · 95% (±2σ) · 99,7% (±3σ)',
    proTips: [
      'Memoriza los percentiles clave: z = −2 (2,3%), −1 (15,9%), 0 (50%), +1 (84,1%), +2 (97,7%).',
      'El Z-score permite comparar manzanas con naranjas aunque tengan medias y escalas distintas.',
      'Con datos sesgados o valores extremos, la mediana describe mejor al caso típico que la media.',
    ],
  },
  'calc-derivative-slope': {
    formulaCard: "f(x) = ax² + bx  ⇒  f'(x) = 2ax + b",
    proTips: [
      'Multiplica el exponente por el coeficiente y réstale 1: esa es toda la regla para polinomios.',
      'Si f\'(x₀) = 0 la recta tangente es plana y estás justo en el vértice de la parábola.',
      'El signo de f\'(x₀) indica al instante si la función crece (+) o decrece (−) en ese punto.',
    ],
  },
  'calc-integral-area': {
    formulaCard: '∫₀ˣ (ax² + b) dt = (a·x³)/3 + b·x',
    proTips: [
      'Sumar por el punto medio cancela parte del error por exceso y defecto de cada barra.',
      'Comprueba que al derivar tu integral vuelvas a obtener la función original.',
      'Duplicar el número de rectángulos reduce drásticamente el error en la regla del punto medio.',
    ],
  },
  'geo-pythagoras-vectors': {
    formulaCard: 'u·v = ux·vx + uy·vy = ‖u‖·‖v‖·cos(θ)  ·  ‖u‖ = √(ux² + uy²)',
    proTips: [
      'Si u·v = 0 los vectores forman exactamente un ángulo recto (90°).',
      'Si u·v > 0 el ángulo es agudo; si u·v < 0 el ángulo es obtuso.',
      'Las ternas pitagóricas clásicas (3,4,5) y (5,12,13) te evitan sacar raíces cuadradas.',
    ],
  },
  'alg-quadratic-visual': {
    formulaCard: 'x² + bx + c = 0  ⇒  (x + b/2)² = (b/2)² − c  ⇒  x = −b/2 ± √Δ/2',
    proTips: [
      'Comprueba las raíces con Vieta: siempre deben sumar −b y multiplicarse para dar c.',
      'Si (b/2)² − c < 0 no hay cortes reales con el eje X.',
      'El eje de simetría de la parábola siempre cae en x = −b/2.',
    ],
  },
  'calc-matrices-2d': {
    formulaCard: 'det([[a, b], [c, d]]) = a·d − b·c',
    proTips: [
      'Recuerda siempre el signo menos entre diagonales: a·d MENOS b·c.',
      'Si el determinante es negativo, la matriz voltea el espacio como un espejo.',
      'Determinante 0 significa que las columnas son paralelas y el área colapsa a 0.',
    ],
  },
  'applied-trigonometry': {
    formulaCard: 'cos²θ + sen²θ = 1  ·  tan θ = sen θ / cos θ  ·  rad = θ·π/180',
    proTips: [
      'Para 0°, 30°, 45°, 60°, 90°, el seno sigue el patrón √0/2, √1/2, √2/2, √3/2, √4/2.',
      'El coseno es la proyección horizontal (x) y el seno es la altura vertical (y).',
      'En 90° y 270° el coseno vale 0 y la tangente no está definida.',
    ],
  },
};

export function getMethodTipsAndFormula(methodId: MethodId): {
  formulaCard: string;
  proTips: string[];
} {
  return TIPS_AND_FORMULAS[methodId];
}

function factorial(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

function closeTo(a: number, b: number, eps = 0.05): boolean {
  return Math.abs(a - b) <= eps;
}

/**
 * Diagnóstico inteligente de errores en español según el método y el valor enviado.
 */
export function diagnoseError({
  methodId,
  inputs,
  submitted,
  expected,
}: {
  methodId: MethodId;
  inputs: MethodInputs;
  submitted: number;
  expected: number;
}): ErrorDiagnosis {
  const { formulaCard, proTips } = getMethodTipsAndFormula(methodId);
  const diff = submitted - expected;
  const absDiff = Math.abs(diff);

  // 1. Errores específicos de alto valor didáctico por método
  if (methodId === 'pct-compound-change') {
    const a = inputs.a;
    const b = inputs.b;
    const c = inputs.c ?? 0;
    const naivePct = b + c;
    const naiveFinal = a * (1 + naivePct / 100);
    if (closeTo(submitted, naiveFinal, 0.2) || closeTo(submitted, naivePct, 0.1)) {
      return {
        code: 'naive-compound-sum',
        headline: '¡Trampa clásica de la suma ingenua!',
        explanation: `Sumaste directamente ${b}% + (${c}%) = ${naivePct}%. Pero el segundo porcentaje se aplica sobre el valor ya modificado, no sobre el original (${a}).`,
        tip: `Encadena factores: ${a} × (1 + ${b}/100) × (1 + ${c}/100) = ${expected}.`,
      };
    }
  }

  if (methodId === 'prob-combinatorics') {
    const n = Math.max(2, Math.min(10, Math.round(inputs.a)));
    const k = Math.max(0, Math.min(n, Math.round(inputs.b)));
    const mode = Math.round(inputs.c ?? 0) === 1 ? 'permutations' : 'combinations';
    const perm = factorial(n) / factorial(n - k);
    const comb = perm / factorial(k);
    if (mode === 'combinations' && k >= 2 && closeTo(submitted, perm, 0.1)) {
      return {
        code: 'confused-npr-ncr',
        headline: 'Calculaste permutaciones (nPr) en vez de combinaciones (nCr)',
        explanation: `Tu respuesta (${submitted}) cuenta el orden como distinto. En combinaciones C(${n}, ${k}), los mismos elementos en distinto orden son el mismo grupo.`,
        tip: `Divide P(${n}, ${k}) = ${perm} entre ${k}! = ${factorial(k)} para obtener ${comb}.`,
      };
    }
    if (mode === 'permutations' && k >= 2 && closeTo(submitted, comb, 0.1)) {
      return {
        code: 'confused-ncr-npr',
        headline: 'Calculaste combinaciones (nCr) en vez de permutaciones (nPr)',
        explanation: `En permutaciones P(${n}, ${k}) el orden SÍ importa, así que no debes dividir entre ${k}!.`,
        tip: `Multiplica C(${n}, ${k}) = ${comb} por ${k}! = ${factorial(k)} para obtener ${perm}.`,
      };
    }
  }

  if (methodId === 'calc-matrices-2d') {
    const a = inputs.a;
    const b = inputs.b;
    const c = inputs.c ?? 0;
    const d = inputs.d ?? 0;
    const addedDiag = a * d + b * c;
    if (b * c !== 0 && closeTo(submitted, addedDiag, 0.05)) {
      return {
        code: 'matrix-added-diagonals',
        headline: 'Sumaste las diagonales en lugar de restarlas',
        explanation: `Obtuviste a·d + b·c = ${addedDiag}. El determinante siempre RESTA la diagonal secundaria.`,
        tip: `Usa ${a}·${d} − (${b}·${c}) = ${a * d} − (${b * c}) = ${expected}.`,
      };
    }
  }

  if (methodId === 'prob-bayes-visual') {
    const sensitivity = inputs.b;
    if (closeTo(submitted, sensitivity, 0.2) && !closeTo(expected, sensitivity, 0.5)) {
      return {
        code: 'bayes-base-rate-fallacy',
        headline: 'Confundiste la sensibilidad con la probabilidad posterior',
        explanation: `Escribiste ${sensitivity}%, que es P(+ | real), no P(real | +). Esta es la famosa falacia de la tasa base.`,
        tip: 'Cuenta en 1000 personas cuántos positivos son reales (VP) y divide entre TODOS los positivos (VP + FP).',
      };
    }
  }

  if (methodId === 'alg-quadratic-visual') {
    const b = inputs.a;
    const c = inputs.b;
    const disc = b * b - 4 * c;
    const halfB = b / 2;
    if (disc >= 0) {
      const sqrtD = Math.sqrt(disc);
      const r1 = Math.max((-b + sqrtD) / 2, (-b - sqrtD) / 2);
      const r2 = Math.min((-b + sqrtD) / 2, (-b - sqrtD) / 2);
      if (r1 !== r2 && closeTo(submitted, r2, 0.05)) {
        return {
          code: 'quadratic-other-root',
          headline: '¡Encontraste la otra raíz real!',
          explanation: `Tu valor (${submitted}) SÍ es una solución válida de la ecuación, pero este ejercicio pide la mayor raíz real (x₁ = ${expected}).`,
          tip: `Desde el vértice x = ${-halfB}, suma +√Δ/2 en vez de restar.`,
        };
      }
    }
    if (halfB !== 0 && (closeTo(submitted, halfB, 0.05) || closeTo(submitted, -halfB, 0.05))) {
      return {
        code: 'quadratic-midpoint-only',
        headline: 'Te quedaste en el centro del cuadrado (±b/2)',
        explanation: `Tu respuesta coincide con b/2 o −b/2 (${submitted}), que es solo el centro de simetría, pero falta sumar el radio √((b/2)² − c).`,
        tip: `Recuerda: x = −b/2 ± √((b/2)² − c).`,
      };
    }
  }

  // 2. Signo opuesto
  if (expected !== 0 && closeTo(submitted + expected, 0, 0.05)) {
    return {
      code: 'opposite-sign',
      headline: '¡Magnitud perfecta, signo invertido!',
      explanation: `Tu valor absoluto coincide con la respuesta, pero obtuviste ${submitted} en lugar de ${expected}.`,
      tip: 'Revisa el signo de los términos y si estás sumando o restando el resultado.',
    };
  }

  // 3. Factor ×10 o ÷10
  if (expected !== 0 && submitted !== 0) {
    const ratio = submitted / expected;
    if (closeTo(ratio, 10, 0.02)) {
      return {
        code: 'factor-10x',
        headline: 'Desviación de un factor ×10 (coma decimal)',
        explanation: `Tu respuesta es exactamente 10 veces mayor que ${expected}. Seguramente sobró un cero o se desplazó la coma a la derecha.`,
        tip: 'Haz una estimación rápida de orden de magnitud antes de confirmar.',
      };
    }
    if (closeTo(ratio, 0.1, 0.005)) {
      return {
        code: 'factor-0.1x',
        headline: 'Desviación de un factor ÷10 (coma decimal)',
        explanation: `Tu respuesta es 10 veces menor que ${expected}. Probablemente faltó un cero o moviste la coma un lugar a la izquierda.`,
        tip: 'Comprueba la posición de las decenas, centenas o el exponente de 10.',
      };
    }
  }

  // 4. Error clásico de llevada (1, 10, 100, 1000)
  const carryUnits = [1, 10, 100, 1000];
  for (const unit of carryUnits) {
    if (closeTo(absDiff, unit, 1e-4)) {
      const direction = diff > 0 ? 'por encima' : 'por debajo';
      return {
        code: `carry-${unit}`,
        headline: `Error clásico de llevada (±${unit})`,
        explanation: `Te quedaste exactamente ${unit} ${direction} del resultado correcto (${expected}).`,
        tip: proTips[0] ?? `Aplica con calma la estructura: ${formulaCard}.`,
      };
    }
  }

  // 5. Error cercano de redondeo
  if (expected !== 0 && absDiff <= 0.5) {
    return {
      code: 'rounding-close',
      headline: '¡Muy cerca! Solo un pequeño error de redondeo',
      explanation: `La diferencia respecto a ${expected} es de apenas ${Number(absDiff.toFixed(3))}.`,
      tip: 'Conserva un decimal extra en los pasos intermedios y redondea únicamente al final.',
    };
  }

  // 6. Fallback didáctico contextual
  return {
    code: 'method-mismatch',
    headline: 'Revisa el paso clave del método',
    explanation: `Enviaste ${submitted} y la respuesta esperada es ${expected} (diferencia: ${diff > 0 ? '+' : ''}${Number(diff.toFixed(2))}).`,
    tip: proTips[0] ?? `Fórmula clave: ${formulaCard}.`,
  };
}

/* ============================================================================
 * Construcción guiada paso a paso (checkpoints interactivos)
 * ========================================================================== */
function extractNumericValue(step: MethodTrace['steps'][number]): number | null {
  if (typeof step.runningValue === 'number' && Number.isFinite(step.runningValue)) {
    return Number(step.runningValue.toFixed(2));
  }

  const candidates: string[] = [];
  if (typeof step.runningValue === 'string') {
    candidates.push(step.runningValue);
  }
  candidates.push(step.expression);

  for (const raw of candidates) {
    // Tomar lo que hay después del último '=' si existe
    const afterEq = raw.includes('=') ? raw.split('=').slice(-1)[0] : raw;
    // Ignorar fracciones puras tipo "17/12" o coordenadas "(3, 4)" como único número ambiguo
    if (/^\s*[-−]?\d+\s*\/\s*\d+\s*$/.test(afterEq)) continue;
    // Limpiar separador de miles en español (ej. 1.000 -> 1000) antes de parsear decimal con coma
    const normalized = afterEq
      .replace(/−/g, '-')
      .replace(/%/g, '')
      .replace(/°/g, '')
      .replace(/\s+/g, ' ');
    const match = normalized.match(/(-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?)/);
    if (!match) continue;
    let token = match[1];
    if (token.includes('.') && token.includes(',')) {
      token = token.replace(/\./g, '').replace(',', '.');
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(token)) {
      token = token.replace(/\./g, '');
    } else if (token.includes(',')) {
      token = token.replace(',', '.');
    }
    const val = Number(token);
    if (Number.isFinite(val)) {
      return Number(val.toFixed(2));
    }
  }
  return null;
}

function buildPlausibleOptions(expected: number, seedOffset: number): number[] {
  const isInt = Number.isInteger(expected);
  const absExp = Math.abs(expected);
  const stepBase = isInt
    ? absExp >= 1000
      ? 100
      : absExp >= 100
      ? 10
      : absExp >= 20
      ? 5
      : 1
    : absExp >= 10
    ? 1
    : 0.5;

  const candidates = new Set<number>([expected]);
  const deltas = [
    stepBase,
    -stepBase,
    stepBase * 2,
    -stepBase * 2,
    isInt ? 1 : 0.1,
    isInt ? -1 : -0.1,
    isInt ? 10 : 0.5,
    isInt ? -10 : -0.5,
    expected !== 0 ? -expected : 3,
  ];

  // Rotar según seedOffset para variedad determinista
  for (let i = 0; i < deltas.length && candidates.size < 4; i++) {
    const d = deltas[(i + seedOffset) % deltas.length];
    const v = Number((expected + d).toFixed(isInt ? 0 : 2));
    if (Number.isFinite(v) && v !== expected) {
      candidates.add(v);
    }
  }

  let extra = 1;
  while (candidates.size < 4) {
    candidates.add(Number((expected + extra).toFixed(isInt ? 0 : 2)));
    extra++;
  }

  return Array.from(candidates)
    .slice(0, 4)
    .sort((a, b) => a - b);
}

/**
 * Extrae entre 2 y 4 checkpoints numéricos interactivos de un MethodTrace.
 */
export function buildStepCheckpoints(trace: MethodTrace): StepCheckpoint[] {
  const extracted: Array<{
    stepIndex: number;
    title: string;
    narration: string;
    expectedValue: number;
  }> = [];

  for (const step of trace.steps) {
    const val = extractNumericValue(step);
    if (val === null) continue;
    extracted.push({
      stepIndex: step.index,
      title: step.title,
      narration: step.narration,
      expectedValue: val,
    });
  }

  if (extracted.length === 0) return [];

  // Seleccionar hasta 4 checkpoints distribuidos (priorizando el último paso)
  let chosen = extracted;
  if (extracted.length > 4) {
    const picked: typeof extracted = [extracted[0]];
    const mid1 = extracted[Math.floor(extracted.length / 3)];
    const mid2 = extracted[Math.floor((2 * extracted.length) / 3)];
    if (mid1.stepIndex !== picked[0].stepIndex) picked.push(mid1);
    if (mid2.stepIndex !== picked[picked.length - 1].stepIndex) picked.push(mid2);
    const last = extracted[extracted.length - 1];
    if (last.stepIndex !== picked[picked.length - 1].stepIndex) picked.push(last);
    chosen = picked.slice(0, 4);
  }

  return chosen.map((item, idx) => {
    const isInt = Number.isInteger(item.expectedValue);
    return {
      stepIndex: item.stepIndex,
      question: `Paso ${item.stepIndex + 1} (${item.title}): ¿qué valor se obtiene?`,
      expectedValue: item.expectedValue,
      tolerance: isInt ? 0 : 0.1,
      hint: item.narration,
      options: buildPlausibleOptions(item.expectedValue, idx + item.stepIndex),
    };
  });
}
