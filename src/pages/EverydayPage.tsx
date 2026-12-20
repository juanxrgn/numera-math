import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calculator,
  Car,
  CheckCircle2,
  ChefHat,
  HelpCircle,
  Lightbulb,
  Percent,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Shuffle,
  Tag,
  Trash2,
  TrendingUp,
  Trophy,
  Utensils,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  EVERYDAY_CATEGORIES,
  METHODS,
  calcCompoundGrowth,
  calcRecipeScale,
  calcRuleOf72,
  calcSequentialDiscount,
  calcTipSplit,
  calcTripMetrics,
  calcUnitPrice,
  calcVatForward,
  calcVatInverse,
  generateEverydayChallenges,
  type EverydayCategoryId,
  type EverydayChallenge,
} from '../engine';
import { useProgressStore } from '../store/useProgressStore';
import type { MethodId } from '../types/math';

interface EverydayPageProps {
  onOpenInLab: (methodId: MethodId) => void;
}

interface RecipeIngredient {
  id: string;
  name: string;
  amount: number;
  unit: string;
}

const CATEGORY_ICON_MAP: Record<EverydayCategoryId, LucideIcon> = {
  discounts: Tag,
  tips: Utensils,
  vat: Receipt,
  finance: TrendingUp,
  travel: Car,
  kitchen: ChefHat,
};

function resolveLabMethod(category: EverydayCategoryId, discountMode: 'chained' | 'unit'): {
  methodId: MethodId;
  label: string;
} {
  const available = new Set<MethodId>(METHODS.map((m) => m.id));
  if (category === 'discounts') {
    if (discountMode === 'chained' && available.has('pct-compound-change')) {
      return { methodId: 'pct-compound-change', label: 'Cambio compuesto en el Lab' };
    }
    return { methodId: 'pct-flip-chunks', label: 'Porcentajes en el Lab' };
  }
  if (category === 'tips') {
    return { methodId: 'pct-flip-chunks', label: '10% y mitades en el Lab' };
  }
  if (category === 'vat') {
    return { methodId: 'div-scaling', label: 'Escalado de división' };
  }
  if (category === 'finance') {
    if (available.has('adv-fermi-log')) {
      return { methodId: 'adv-fermi-log', label: 'Escala exponencial en el Lab' };
    }
    return { methodId: 'adv-squares-roots', label: 'Potencias y crecimiento' };
  }
  if (category === 'travel') {
    return { methodId: 'div-chunking', label: 'División por bloques' };
  }
  return { methodId: 'mul-halving-doubling', label: 'Mitad y doble en el Lab' };
}

const INITIAL_INGREDIENTS: RecipeIngredient[] = [
  { id: 'ing-1', name: 'Harina de fuerza', amount: 250, unit: 'g' },
  { id: 'ing-2', name: 'Leche entera', amount: 300, unit: 'ml' },
  { id: 'ing-3', name: 'Huevos', amount: 2, unit: 'uds' },
  { id: 'ing-4', name: 'Mantequilla', amount: 40, unit: 'g' },
];

const BATCH_SIZE = 12;

function fmtMoney(value: number): string {
  return value.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtNum(value: number, maxDecimals = 2): string {
  return value.toLocaleString('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

function formatScaleBadge(factor: number): string {
  if (Math.abs(factor - 1) < 0.001) return '×1 (igual)';
  if (Math.abs(factor - 0.5) < 0.001) return '÷2 (×0,5)';
  if (Math.abs(factor - 0.25) < 0.001) return '÷4 (×0,25)';
  if (Math.abs(factor - 0.75) < 0.001) return '×¾ (×0,75)';
  if (Math.abs(factor - 1.5) < 0.001) return '×1,5 (+50%)';
  if (Math.abs(factor - 2) < 0.001) return '×2 (el doble)';
  if (Math.abs(factor - 3) < 0.001) return '×3 (el triple)';
  if (factor < 1 && factor > 0) {
    const inv = 1 / factor;
    if (Math.abs(inv - Math.round(inv)) < 0.02) {
      return `÷${Math.round(inv)} (×${fmtNum(factor, 2)})`;
    }
  }
  return `×${fmtNum(factor, 2)}`;
}

function MentalStepsBox({
  steps,
  accent,
  title = 'Cálculo mental paso a paso',
}: {
  steps: string[];
  accent: string;
  title?: string;
}) {
  return (
    <div
      className="liquid-glass-inset rounded-[24px] p-4.5"
      style={{
        borderColor: `color-mix(in srgb, ${accent} 24%, var(--border-subtle))`,
      }}
    >
      <div className="mb-3 flex items-center gap-2">
        <Lightbulb className="h-4 w-4 shrink-0" style={{ color: accent }} />
        <h4
          className="text-[11px] font-semibold tracking-[0.12em] uppercase"
          style={{ color: accent }}
        >
          {title}
        </h4>
      </div>
      <ol className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {steps.map((step, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span
              className="font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
              style={{
                backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
                color: accent,
              }}
            >
              {idx + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  accent,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  accent: string;
  onChange: (next: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(0.0001, max - min)) * 100));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </label>
        <span
          className="font-mono-num liquid-glass-inset rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
        style={{
          background: `linear-gradient(90deg, ${accent} 0%, ${accent} ${pct}%, var(--border-strong) ${pct}%, var(--border-strong) 100%)`,
          accentColor: accent,
        }}
      />
    </div>
  );
}

export function EverydayPage({ onOpenInLab }: EverydayPageProps) {
  const { state, completeEverydayChallenge } = useProgressStore();

  const [mainTab, setMainTab] = useState<'simulators' | 'challenges'>('simulators');
  const [activeCategory, setActiveCategory] = useState<EverydayCategoryId>('discounts');

  // 1. Descuentos y Supermercado
  const [discountMode, setDiscountMode] = useState<'chained' | 'unit'>('chained');
  const [origPrice, setOrigPrice] = useState(120);
  const [d1, setD1] = useState(20);
  const [d2, setD2] = useState(15);
  const [priceA, setPriceA] = useState(3.4);
  const [gramsA, setGramsA] = useState(400);
  const [priceB, setPriceB] = useState(5.6);
  const [gramsB, setGramsB] = useState(750);

  // 2. Propinas y Reparto
  const [bill, setBill] = useState(86);
  const [tipPct, setTipPct] = useState(10);
  const [people, setPeople] = useState(4);

  // 3. IVA Directo e Inverso
  const [vatMode, setVatMode] = useState<'forward' | 'inverse'>('inverse');
  const [vatAmountInput, setVatAmountInput] = useState(121);
  const [vatRate, setVatRate] = useState(21);

  // 4. Regla del 72 e Interés Compuesto
  const [principal, setPrincipal] = useState(5000);
  const [annualRate, setAnnualRate] = useState(8);
  const [years, setYears] = useState(20);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  // 5. Viajes, Tiempo y Consumo
  const [distanceKm, setDistanceKm] = useState(360);
  const [speedKmh, setSpeedKmh] = useState(100);
  const [consumption, setConsumption] = useState(6.2);
  const [fuelPrice, setFuelPrice] = useState(1.65);

  // 6. Escalas de Cocina
  const [origServings, setOrigServings] = useState(4);
  const [targetServings, setTargetServings] = useState(6);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(INITIAL_INGREDIENTS);
  const [newIngName, setNewIngName] = useState('');
  const [newIngAmount, setNewIngAmount] = useState('100');
  const [newIngUnit, setNewIngUnit] = useState('g');

  // Retos del Día a Día (procedural infinito)
  const [batchNumber, setBatchNumber] = useState(1);
  const [challengeCategoryFilter, setChallengeCategoryFilter] = useState<'all' | EverydayCategoryId>(
    'all',
  );
  const [challenges, setChallenges] = useState<EverydayChallenge[]>(() =>
    generateEverydayChallenges(BATCH_SIZE),
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<
    Record<string, { isCorrect: boolean; submitted: number; awarded: boolean }>
  >({});

  const activeCategoryMeta =
    EVERYDAY_CATEGORIES.find((cat) => cat.id === activeCategory) ?? EVERYDAY_CATEGORIES[0];

  // Cálculos memorizados
  const chained = useMemo(() => calcSequentialDiscount(origPrice, d1, d2), [origPrice, d1, d2]);
  const unitComp = useMemo(
    () => calcUnitPrice(priceA, gramsA, priceB, gramsB),
    [priceA, gramsA, priceB, gramsB],
  );
  const tipData = useMemo(() => calcTipSplit(bill, tipPct, people), [bill, tipPct, people]);
  const vatForward = useMemo(() => calcVatForward(vatAmountInput, vatRate), [vatAmountInput, vatRate]);
  const vatInverse = useMemo(() => calcVatInverse(vatAmountInput, vatRate), [vatAmountInput, vatRate]);
  const rule72 = useMemo(() => calcRuleOf72(annualRate), [annualRate]);
  const compound = useMemo(
    () => calcCompoundGrowth(principal, annualRate, years),
    [principal, annualRate, years],
  );
  const trip = useMemo(
    () => calcTripMetrics(distanceKm, speedKmh, consumption, fuelPrice),
    [distanceKm, speedKmh, consumption, fuelPrice],
  );
  const recipe = useMemo(
    () =>
      calcRecipeScale(
        origServings,
        targetServings,
        ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
      ),
    [origServings, targetServings, ingredients],
  );

  // Filtrado de retos por categoría
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ch of challenges) {
      counts[ch.category] = (counts[ch.category] ?? 0) + 1;
    }
    return counts;
  }, [challenges]);

  const filteredChallenges = useMemo(
    () =>
      challengeCategoryFilter === 'all'
        ? challenges
        : challenges.filter((c) => c.category === challengeCategoryFilter),
    [challenges, challengeCategoryFilter],
  );

  const batchSolvedCount = useMemo(
    () => challenges.filter((c) => results[c.id]?.isCorrect).length,
    [challenges, results],
  );

  // Gráfica SVG de Interés Compuesto vs Simple
  const chartW = 680;
  const chartH = 264;
  const padL = 62;
  const padR = 24;
  const padT = 26;
  const padB = 38;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxVal = Math.max(
    principal * 2.1,
    ...compound.points.map((pt) => Math.max(pt.compound, pt.simple)),
  );
  const maxYear = Math.max(1, years);

  const xForYear = (yr: number) => padL + (yr / maxYear) * plotW;
  const yForAmount = (amt: number) => padT + plotH - (amt / maxVal) * plotH;

  const compoundPath = compound.points
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xForYear(pt.year).toFixed(1)} ${yForAmount(pt.compound).toFixed(1)}`,
    )
    .join(' ');
  const simplePath = compound.points
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xForYear(pt.year).toFixed(1)} ${yForAmount(pt.simple).toFixed(1)}`,
    )
    .join(' ');

  const compoundAreaPath =
    compound.points.length > 0
      ? `${compoundPath} L ${xForYear(compound.points[compound.points.length - 1].year).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xForYear(compound.points[0].year).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const doubleLineInRange = rule72.rule72Years <= years && Number.isFinite(rule72.rule72Years);
  const hoveredPoint =
    hoveredYear !== null ? compound.points.find((pt) => pt.year === hoveredYear) ?? null : null;

  const handleAddIngredient = () => {
    const trimmed = newIngName.trim();
    const numeric = Number(newIngAmount.replace(',', '.'));
    if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) return;

    setIngredients((prev) => [
      ...prev,
      {
        id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        amount: numeric,
        unit: newIngUnit.trim() || 'uds',
      },
    ]);
    setNewIngName('');
    setNewIngAmount('100');
  };

  const handleCheckChallenge = (challenge: EverydayChallenge) => {
    const raw = (answers[challenge.id] ?? '').replace(',', '.').trim();
    const parsed = Number(raw);
    if (!raw || !Number.isFinite(parsed)) return;

    const isCorrect = Math.abs(parsed - challenge.answer) <= challenge.tolerance;
    const prevResult = results[challenge.id];
    const shouldAward = isCorrect && !prevResult?.awarded;

    if (shouldAward) {
      completeEverydayChallenge(30);
    }

    setResults((prev) => ({
      ...prev,
      [challenge.id]: {
        isCorrect,
        submitted: parsed,
        awarded: Boolean(prevResult?.awarded || shouldAward),
      },
    }));
  };

  const handleRegenerateChallenges = () => {
    const freshBatch = generateEverydayChallenges(BATCH_SIZE);
    setChallenges(freshBatch);
    setBatchNumber((n) => n + 1);
    setAnswers({});
    setHintsOpen({});
    setResults({});
  };

  const labLink = resolveLabMethod(activeCategory, discountMode);

  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-5 px-3.5 py-4 sm:space-y-7 sm:px-6 sm:py-6 lg:px-8">
      {/* Encabezado */}
      <header className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <p
            className="text-xs font-semibold tracking-[0.16em] uppercase"
            style={{ color: 'var(--accent-emerald)' }}
          >
            Matemáticas de Vida Real
          </p>
          <h1
            className="font-display mt-1 text-2xl font-bold sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Del Cálculo Mental al Mundo Real
          </h1>
          <p
            className="mt-1 hidden max-w-2xl text-sm leading-relaxed sm:mt-1.5 sm:block"
            style={{ color: 'var(--text-secondary)' }}
          >
            Descuentos reales, propinas sin calculadora, IVA inverso, interés compuesto, viajes y
            recetas con trucos mentales listos para aplicar hoy mismo.
          </p>
        </div>

        {/* Selector principal de pestañas en cápsula de cristal */}
        <div
          className="liquid-glass-inset inline-flex max-w-full rounded-full p-1"
          role="tablist"
          aria-label="Secciones de Vida Real"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'simulators'}
            onClick={() => setMainTab('simulators')}
            className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              mainTab === 'simulators' ? 'liquid-glass-pill' : ''
            }`}
            style={{
              color: mainTab === 'simulators' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Calculator className="h-4 w-4 shrink-0" />
            <span>Simuladores</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'challenges'}
            onClick={() => setMainTab('challenges')}
            className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              mainTab === 'challenges' ? 'liquid-glass-pill' : ''
            }`}
            style={{
              color: mainTab === 'challenges' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span>
              Retos<span className="hidden sm:inline"> del Día a Día</span>
            </span>
          </button>
        </div>
      </header>

      {mainTab === 'simulators' ? (
        <div className="min-w-0 space-y-5 sm:space-y-6">
          {/* Selector de los 6 módulos */}
          <nav
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5"
            aria-label="Módulos de simulación"
          >
            {EVERYDAY_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.id];
              const isActive = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex min-w-0 items-center gap-2.5 rounded-[22px] p-3 text-left transition-all sm:items-start sm:gap-3.5 sm:rounded-[26px] sm:p-3.5 ${
                    isActive ? 'liquid-glass-strong' : 'liquid-glass hover:-translate-y-0.5'
                  }`}
                  style={{
                    borderColor: isActive
                      ? `color-mix(in srgb, ${cat.color} 44%, var(--glass-edge))`
                      : 'var(--glass-edge)',
                  }}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 sm:rounded-2xl"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${cat.color} 13%, transparent)`,
                      border: `1px solid color-mix(in srgb, ${cat.color} 22%, transparent)`,
                      color: cat.color,
                    }}
                  >
                    <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="font-display text-xs leading-snug font-semibold sm:text-sm"
                      style={{
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {cat.title}
                    </p>
                    <p
                      className="mt-1 hidden text-xs leading-relaxed sm:block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {cat.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Contenedor principal del simulador activo */}
          <section className="liquid-glass-strong min-w-0 rounded-[32px] p-4 sm:p-7">
            <div
              className="mb-5 flex flex-col gap-3 border-b pb-4 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: activeCategoryMeta.color }}
                  />
                  <h2
                    className="font-display text-xl font-bold sm:text-2xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {activeCategoryMeta.title}
                  </h2>
                </div>
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <strong style={{ color: activeCategoryMeta.color }}>Truco rápido:</strong>{' '}
                  {activeCategoryMeta.mentalTrick}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenInLab(labLink.methodId)}
                className="liquid-glass-pill inline-flex min-h-[38px] shrink-0 self-start items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold sm:self-auto"
                style={{
                  borderColor: `color-mix(in srgb, ${activeCategoryMeta.color} 36%, var(--glass-edge))`,
                  color: activeCategoryMeta.color,
                }}
              >
                <span>{labLink.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>

            {/* 1. DESCUENTOS Y SUPERMERCADO */}
            {activeCategory === 'discounts' && (
              <div className="space-y-6">
                <div className="liquid-glass-inset inline-flex max-w-full flex-wrap rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => setDiscountMode('chained')}
                    className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:px-4 ${
                      discountMode === 'chained' ? 'liquid-glass-pill' : ''
                    }`}
                    style={{
                      color: discountMode === 'chained' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    Encadenados
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountMode('unit')}
                    className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:px-4 ${
                      discountMode === 'unit' ? 'liquid-glass-pill' : ''
                    }`}
                    style={{
                      color: discountMode === 'unit' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    Comparador €/kg
                  </button>
                </div>

                {discountMode === 'chained' ? (
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="min-w-0 space-y-5 lg:col-span-5">
                      <SliderField
                        label="Precio original"
                        value={origPrice}
                        min={10}
                        max={500}
                        step={5}
                        display={`${fmtMoney(origPrice)} €`}
                        accent="var(--accent-amber)"
                        onChange={setOrigPrice}
                      />
                      <SliderField
                        label="Primer descuento"
                        value={d1}
                        min={5}
                        max={70}
                        step={5}
                        display={`−${d1}%`}
                        accent="var(--accent-cyan)"
                        onChange={setD1}
                      />
                      <SliderField
                        label="Segundo descuento adicional"
                        value={d2}
                        min={5}
                        max={60}
                        step={5}
                        display={`−${d2}%`}
                        accent="var(--accent-emerald)"
                        onChange={setD2}
                      />

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p
                            className="text-[11px] font-medium tracking-wide uppercase"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Precio final real
                          </p>
                          <p
                            className="font-mono-num mt-1.5 text-2xl font-bold"
                            style={{ color: 'var(--accent-emerald)' }}
                          >
                            {fmtMoney(chained.finalPrice)} €
                          </p>
                          <p
                            className="font-mono-num mt-0.5 text-[11px]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Ahorras {fmtMoney(chained.totalSaved)} €
                          </p>
                        </div>
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p
                            className="text-[11px] font-medium tracking-wide uppercase"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Descuento real
                          </p>
                          <p
                            className="font-mono-num mt-1.5 text-2xl font-bold"
                            style={{ color: 'var(--accent-cyan)' }}
                          >
                            −{fmtNum(chained.effectiveDiscountPct, 1)}%
                          </p>
                          <p
                            className="font-mono-num mt-0.5 text-[11px]"
                            style={{ color: 'var(--accent-rose)' }}
                          >
                            No es −{chained.naiveWrongDiscountPct}%
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-4 lg:col-span-7">
                      <div className="liquid-glass-inset rounded-[24px] p-4 sm:p-4.5">
                        <p
                          className="mb-3 text-[11px] font-semibold tracking-[0.12em] uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Comparativa visual: por qué {d1}% + {d2}% ≠ {chained.naiveWrongDiscountPct}%
                        </p>
                        {(() => {
                          const naiveFinal = Math.max(
                            0,
                            origPrice * (1 - chained.naiveWrongDiscountPct / 100),
                          );
                          const rows = [
                            {
                              label: 'Precio original',
                              value: origPrice,
                              pct: 100,
                              color: 'var(--text-muted)',
                              note: '100% base',
                            },
                            {
                              label: `Real (−${d1}% y luego −${d2}%)`,
                              value: chained.finalPrice,
                              pct: (chained.finalPrice / Math.max(1, origPrice)) * 100,
                              color: 'var(--accent-emerald)',
                              note: `−${fmtNum(chained.effectiveDiscountPct, 1)}% real`,
                            },
                            {
                              label: `Error común (−${chained.naiveWrongDiscountPct}% sumado)`,
                              value: naiveFinal,
                              pct: (naiveFinal / Math.max(1, origPrice)) * 100,
                              color: 'var(--accent-rose)',
                              note: `−${fmtNum(chained.naiveWrongDiscountPct, 0)}% falso`,
                            },
                          ];

                          return (
                            <svg
                              viewBox="0 0 600 185"
                              className="h-auto w-full"
                              role="img"
                              aria-label="Barras comparando precio original, descuento encadenado real y descuento falso sumado"
                            >
                              {rows.map((row, idx) => {
                                const y = 18 + idx * 56;
                                const barW = Math.max(
                                  8,
                                  (Math.max(0, Math.min(100, row.pct)) / 100) * 595,
                                );
                                return (
                                  <g key={row.label}>
                                    <text
                                      x={0}
                                      y={y + 12}
                                      fontSize="12"
                                      fontWeight="600"
                                      fill="var(--text-secondary)"
                                    >
                                      {row.label}
                                    </text>
                                    <text
                                      x={595}
                                      y={y + 12}
                                      textAnchor="end"
                                      fontSize="12"
                                      fontWeight="700"
                                      fill={row.color}
                                      className="font-mono-num"
                                    >
                                      {fmtMoney(row.value)} € · {row.note}
                                    </text>
                                    <rect
                                      x={0}
                                      y={y + 20}
                                      width={595}
                                      height={20}
                                      rx={10}
                                      fill="var(--border-subtle)"
                                    />
                                    <rect
                                      x={0}
                                      y={y + 20}
                                      width={barW}
                                      height={20}
                                      rx={10}
                                      fill={row.color}
                                      opacity={0.82}
                                    />
                                  </g>
                                );
                              })}
                            </svg>
                          );
                        })()}
                      </div>
                      <MentalStepsBox steps={chained.shortcutSteps} accent="var(--accent-emerald)" />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:col-span-7">
                      {[
                        {
                          key: 'A' as const,
                          title: 'Producto A',
                          price: priceA,
                          grams: gramsA,
                          perKg: unitComp.pricePerKgA,
                          setPrice: setPriceA,
                          setGrams: setGramsA,
                          color: 'var(--accent-cyan)',
                        },
                        {
                          key: 'B' as const,
                          title: 'Producto B',
                          price: priceB,
                          grams: gramsB,
                          perKg: unitComp.pricePerKgB,
                          setPrice: setPriceB,
                          setGrams: setGramsB,
                          color: 'var(--accent-violet)',
                        },
                      ].map((prod) => {
                        const isWinner = unitComp.winner === prod.key;
                        return (
                          <div
                            key={prod.key}
                            className={`flex flex-col justify-between rounded-[26px] p-5 transition-all ${
                              isWinner ? 'liquid-glass' : 'liquid-glass-inset'
                            }`}
                            style={{
                              backgroundColor: isWinner ? 'var(--accent-emerald-soft)' : undefined,
                              borderColor: isWinner
                                ? 'color-mix(in srgb, var(--accent-emerald) 38%, var(--glass-edge))'
                                : undefined,
                            }}
                          >
                            <div>
                              <div className="mb-3.5 flex items-center justify-between gap-2">
                                <h3
                                  className="font-display text-lg font-semibold"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {prod.title}
                                </h3>
                                {isWinner && (
                                  <span
                                    className="liquid-glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                                    style={{
                                      color: 'var(--accent-emerald)',
                                      borderColor:
                                        'color-mix(in srgb, var(--accent-emerald) 35%, var(--glass-edge))',
                                    }}
                                  >
                                    <ShoppingBag className="h-3 w-3" />
                                    Mejor opción
                                  </span>
                                )}
                              </div>

                              <div className="space-y-3">
                                <label
                                  className="block text-xs font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  Precio (€)
                                  <input
                                    type="number"
                                    min={0.1}
                                    step={0.1}
                                    value={prod.price}
                                    onChange={(e) =>
                                      prod.setPrice(Math.max(0.1, Number(e.target.value) || 0.1))
                                    }
                                    className="font-mono-num liquid-glass-inset mt-1.5 min-h-[42px] w-full rounded-2xl px-3.5 py-2 text-base font-semibold outline-none sm:text-sm"
                                    style={{ color: 'var(--text-primary)' }}
                                  />
                                </label>
                                <label
                                  className="block text-xs font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  Peso (gramos)
                                  <input
                                    type="number"
                                    min={10}
                                    step={25}
                                    value={prod.grams}
                                    onChange={(e) =>
                                      prod.setGrams(Math.max(10, Number(e.target.value) || 10))
                                    }
                                    className="font-mono-num liquid-glass-inset mt-1.5 min-h-[42px] w-full rounded-2xl px-3.5 py-2 text-base font-semibold outline-none sm:text-sm"
                                    style={{ color: 'var(--text-primary)' }}
                                  />
                                </label>
                              </div>
                            </div>

                            <div
                              className="mt-4 border-t pt-3.5"
                              style={{ borderColor: 'var(--border-subtle)' }}
                            >
                              <p
                                className="text-[11px] font-medium uppercase"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Precio por kilogramo
                              </p>
                              <p
                                className="font-mono-num mt-0.5 text-2xl font-bold"
                                style={{ color: isWinner ? 'var(--accent-emerald)' : prod.color }}
                              >
                                {fmtMoney(prod.perKg)} €/kg
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="min-w-0 space-y-4 lg:col-span-5">
                      <div className="liquid-glass-inset rounded-[24px] p-5 text-center">
                        <p
                          className="text-[11px] font-semibold tracking-[0.12em] uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Veredicto
                        </p>
                        <p
                          className="font-display mt-1.5 text-xl font-bold"
                          style={{ color: 'var(--accent-emerald)' }}
                        >
                          {unitComp.winner === 'tie'
                            ? 'Empate exacto en precio/kg'
                            : `El Producto ${unitComp.winner} ahorra un ${fmtNum(unitComp.savingsPct, 1)}%`}
                        </p>
                      </div>
                      <MentalStepsBox steps={unitComp.shortcutSteps} accent="var(--accent-cyan)" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. PROPINAS Y REPARTO */}
            {activeCategory === 'tips' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-5 lg:col-span-5">
                  <SliderField
                    label="Importe de la cuenta"
                    value={bill}
                    min={10}
                    max={400}
                    step={2}
                    display={`${fmtMoney(bill)} €`}
                    accent="var(--accent-amber)"
                    onChange={setBill}
                  />

                  <div>
                    <p
                      className="mb-2 text-sm font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Porcentaje de propina
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[5, 10, 15, 20].map((pct) => {
                        const selected = tipPct === pct;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setTipPct(pct)}
                            className={`font-mono-num rounded-full py-2.5 text-sm font-bold transition-all ${
                              selected ? 'liquid-glass-pill' : 'liquid-glass-inset'
                            }`}
                            style={{
                              borderColor: selected
                                ? 'color-mix(in srgb, var(--accent-amber) 45%, var(--glass-edge))'
                                : undefined,
                              backgroundColor: selected ? 'var(--accent-amber-soft)' : undefined,
                              color: selected ? 'var(--accent-amber)' : 'var(--text-secondary)',
                            }}
                          >
                            {pct}%
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <SliderField
                    label="Número de comensales"
                    value={people}
                    min={1}
                    max={12}
                    step={1}
                    display={`${people} ${people === 1 ? 'persona' : 'personas'}`}
                    accent="var(--accent-cyan)"
                    onChange={setPeople}
                  />

                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    <div className="liquid-glass-inset rounded-[20px] p-3.5">
                      <p className="text-[10px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Propina
                      </p>
                      <p
                        className="font-mono-num mt-1 text-base font-bold sm:text-lg"
                        style={{ color: 'var(--accent-amber)' }}
                      >
                        {fmtMoney(tipData.tipAmount)} €
                      </p>
                    </div>
                    <div className="liquid-glass-inset rounded-[20px] p-3.5">
                      <p className="text-[10px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Total
                      </p>
                      <p
                        className="font-mono-num mt-1 text-base font-bold sm:text-lg"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {fmtMoney(tipData.totalWithTip)} €
                      </p>
                    </div>
                    <div className="liquid-glass-inset rounded-[20px] p-3.5">
                      <p className="text-[10px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Por persona
                      </p>
                      <p
                        className="font-mono-num mt-1 text-base font-bold sm:text-lg"
                        style={{ color: 'var(--accent-emerald)' }}
                      >
                        {fmtMoney(tipData.perPerson)} €
                      </p>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 space-y-4 lg:col-span-7">
                  <div className="liquid-glass-inset rounded-[24px] p-4 sm:p-4.5">
                    <p
                      className="mb-3 text-[11px] font-semibold tracking-[0.12em] uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Composición de la cuenta y reparto ({people}{' '}
                      {people === 1 ? 'parte' : 'partes'})
                    </p>
                    <svg
                      viewBox="0 0 600 112"
                      className="h-auto w-full"
                      role="img"
                      aria-label="Barra proporcional de cuenta base y propina dividida entre comensales"
                    >
                      {(() => {
                        const baseRatio = bill / Math.max(0.01, tipData.totalWithTip);
                        const baseW = baseRatio * 580;
                        const tipW = Math.max(4, 580 - baseW);
                        return (
                          <g>
                            <rect
                              x={10}
                              y={24}
                              width={baseW}
                              height={36}
                              rx={10}
                              fill="var(--accent-cyan)"
                              opacity={0.82}
                            />
                            <rect
                              x={10 + baseW + 2}
                              y={24}
                              width={Math.max(4, tipW - 2)}
                              height={36}
                              rx={10}
                              fill="var(--accent-amber)"
                              opacity={0.86}
                            />
                            {Array.from({ length: Math.max(0, people - 1) }).map((_, idx) => {
                              const x = 10 + ((idx + 1) / people) * 580;
                              return (
                                <line
                                  key={idx}
                                  x1={x}
                                  x2={x}
                                  y1={20}
                                  y2={64}
                                  stroke="var(--bg-canvas)"
                                  strokeWidth="2.5"
                                  strokeDasharray="4 3"
                                />
                              );
                            })}
                            <text
                              x={12}
                              y={16}
                              fontSize="11"
                              fontWeight="600"
                              fill="var(--accent-cyan)"
                              className="font-mono-num"
                            >
                              Cuenta base: {fmtMoney(bill)} €
                            </text>
                            <text
                              x={590}
                              y={16}
                              textAnchor="end"
                              fontSize="11"
                              fontWeight="600"
                              fill="var(--accent-amber)"
                              className="font-mono-num"
                            >
                              +{tipPct}% propina ({fmtMoney(tipData.tipAmount)} €)
                            </text>
                            <text
                              x={300}
                              y={90}
                              textAnchor="middle"
                              fontSize="13"
                              fontWeight="700"
                              fill="var(--accent-emerald)"
                              className="font-mono-num"
                            >
                              Cada comensal paga {fmtMoney(tipData.perPerson)} €
                            </text>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>

                  <MentalStepsBox
                    title="Truco mental: divide entre 10 y usa mitades"
                    steps={tipData.shortcutSteps}
                    accent="var(--accent-amber)"
                  />
                </div>
              </div>
            )}

            {/* 3. IVA DIRECTO E INVERSO */}
            {activeCategory === 'vat' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="liquid-glass-inset inline-flex max-w-full flex-wrap rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => setVatMode('forward')}
                      className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:px-4 ${
                        vatMode === 'forward' ? 'liquid-glass-pill' : ''
                      }`}
                      style={{
                        color: vatMode === 'forward' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      Añadir IVA
                    </button>
                    <button
                      type="button"
                      onClick={() => setVatMode('inverse')}
                      className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:px-4 ${
                        vatMode === 'inverse' ? 'liquid-glass-pill' : ''
                      }`}
                      style={{
                        color: vatMode === 'inverse' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      Quitar IVA
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      Tipo IVA:
                    </span>
                    {[21, 10, 4].map((r) => {
                      const active = vatRate === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setVatRate(r)}
                          className={`font-mono-num min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                            active ? 'liquid-glass-pill' : 'liquid-glass-inset'
                          }`}
                          style={{
                            backgroundColor: active ? 'var(--accent-violet-soft)' : undefined,
                            borderColor: active
                              ? 'color-mix(in srgb, var(--accent-violet) 42%, var(--glass-edge))'
                              : undefined,
                            color: active ? 'var(--accent-violet)' : 'var(--text-secondary)',
                          }}
                        >
                          {r}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="min-w-0 space-y-5 lg:col-span-5">
                    <label
                      className="block text-sm font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {vatMode === 'forward'
                        ? 'Precio sin IVA (base imponible)'
                        : 'Precio final con IVA incluido'}
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={vatAmountInput}
                          onChange={(e) =>
                            setVatAmountInput(Math.max(1, Number(e.target.value) || 1))
                          }
                          className="font-mono-num liquid-glass-inset min-h-[42px] w-full rounded-2xl px-4 py-2.5 text-base font-bold outline-none sm:text-lg"
                          style={{ color: 'var(--text-primary)' }}
                        />
                        <span
                          className="font-mono-num text-lg font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          €
                        </span>
                      </div>
                    </label>

                    <SliderField
                      label="Ajuste rápido"
                      value={Math.min(1000, vatAmountInput)}
                      min={10}
                      max={1000}
                      step={5}
                      display={`${fmtMoney(vatAmountInput)} €`}
                      accent="var(--accent-violet)"
                      onChange={setVatAmountInput}
                    />

                    {vatMode === 'forward' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                            Cuota IVA (+{vatRate}%)
                          </p>
                          <p
                            className="font-mono-num mt-1 text-xl font-bold"
                            style={{ color: 'var(--accent-violet)' }}
                          >
                            +{fmtMoney(vatForward.vat)} €
                          </p>
                        </div>
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                            Precio total
                          </p>
                          <p
                            className="font-mono-num mt-1 text-xl font-bold"
                            style={{ color: 'var(--accent-emerald)' }}
                          >
                            {fmtMoney(vatForward.gross)} €
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                            Base real (÷ {fmtNum(1 + vatRate / 100, 2)})
                          </p>
                          <p
                            className="font-mono-num mt-1 text-xl font-bold"
                            style={{ color: 'var(--accent-emerald)' }}
                          >
                            {fmtMoney(vatInverse.net)} €
                          </p>
                        </div>
                        <div className="liquid-glass-inset rounded-[22px] p-4">
                          <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                            IVA real incluido
                          </p>
                          <p
                            className="font-mono-num mt-1 text-xl font-bold"
                            style={{ color: 'var(--accent-violet)' }}
                          >
                            {fmtMoney(vatInverse.vat)} €
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-4 lg:col-span-7">
                    {vatMode === 'inverse' && (
                      <div
                        className="liquid-glass-inset rounded-[24px] p-4.5"
                        style={{
                          borderColor:
                            'color-mix(in srgb, var(--accent-rose) 32%, var(--border-subtle))',
                          backgroundColor: 'var(--accent-rose-soft)',
                        }}
                      >
                        {(() => {
                          const wrongNet = vatAmountInput * (1 - vatRate / 100);
                          const errorDiff = Math.abs(vatInverse.net - wrongNet);
                          return (
                            <div>
                              <p
                                className="text-[11px] font-bold tracking-[0.12em] uppercase"
                                style={{ color: 'var(--accent-rose)' }}
                              >
                                Trampa clásica: no restes el {vatRate}%
                              </p>
                              <p
                                className="mt-1.5 text-sm leading-relaxed"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                Si restas el {vatRate}% a {fmtMoney(vatAmountInput)} € obtienes{' '}
                                <strong className="font-mono-num" style={{ color: 'var(--accent-rose)' }}>
                                  {fmtMoney(wrongNet)} €
                                </strong>
                                , pero al volver a sumar el {vatRate}% no regresas al original
                                (desviación de{' '}
                                <strong className="font-mono-num">{fmtMoney(errorDiff)} €</strong>).
                                Lo correcto siempre es dividir entre{' '}
                                <strong className="font-mono-num">
                                  {fmtNum(1 + vatRate / 100, 2)}
                                </strong>
                                .
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="liquid-glass-inset rounded-[24px] p-4.5">
                      <svg
                        viewBox="0 0 600 84"
                        className="h-auto w-full"
                        role="img"
                        aria-label="Desglose visual entre base imponible y cuota de IVA"
                      >
                        {(() => {
                          const netVal = vatMode === 'forward' ? vatAmountInput : vatInverse.net;
                          const vatVal = vatMode === 'forward' ? vatForward.vat : vatInverse.vat;
                          const total = Math.max(0.01, netVal + vatVal);
                          const netW = (netVal / total) * 580;
                          const vatW = Math.max(6, 580 - netW);
                          return (
                            <g>
                              <rect
                                x={10}
                                y={24}
                                width={netW}
                                height={32}
                                rx={10}
                                fill="var(--accent-emerald)"
                                opacity={0.85}
                              />
                              <rect
                                x={10 + netW + 2}
                                y={24}
                                width={Math.max(4, vatW - 2)}
                                height={32}
                                rx={10}
                                fill="var(--accent-violet)"
                                opacity={0.85}
                              />
                              <text
                                x={12}
                                y={16}
                                fontSize="11"
                                fontWeight="600"
                                fill="var(--accent-emerald)"
                                className="font-mono-num"
                              >
                                Base neta: {fmtMoney(netVal)} €
                              </text>
                              <text
                                x={590}
                                y={16}
                                textAnchor="end"
                                fontSize="11"
                                fontWeight="600"
                                fill="var(--accent-violet)"
                                className="font-mono-num"
                              >
                                IVA ({vatRate}%): {fmtMoney(vatVal)} €
                              </text>
                              <text
                                x={300}
                                y={76}
                                textAnchor="middle"
                                fontSize="12"
                                fontWeight="600"
                                fill="var(--text-secondary)"
                                className="font-mono-num"
                              >
                                Total bruto = {fmtMoney(total)} €
                              </text>
                            </g>
                          );
                        })()}
                      </svg>
                    </div>

                    <MentalStepsBox
                      steps={
                        vatMode === 'forward' ? vatForward.shortcutSteps : vatInverse.shortcutSteps
                      }
                      accent="var(--accent-violet)"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. REGLA DEL 72 E INTERÉS COMPUESTO */}
            {activeCategory === 'finance' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-5 lg:col-span-4">
                  <SliderField
                    label="Capital inicial"
                    value={principal}
                    min={500}
                    max={50000}
                    step={500}
                    display={`${fmtNum(principal, 0)} €`}
                    accent="var(--accent-cyan)"
                    onChange={setPrincipal}
                  />
                  <SliderField
                    label="Interés anual"
                    value={annualRate}
                    min={1}
                    max={20}
                    step={0.5}
                    display={`${fmtNum(annualRate, 1)}%`}
                    accent="var(--accent-emerald)"
                    onChange={setAnnualRate}
                  />
                  <SliderField
                    label="Horizonte temporal"
                    value={years}
                    min={5}
                    max={40}
                    step={1}
                    display={`${years} años`}
                    accent="var(--accent-amber)"
                    onChange={setYears}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Capital final
                      </p>
                      <p
                        className="font-mono-num mt-1 whitespace-nowrap text-base font-bold sm:text-lg"
                        style={{ color: 'var(--accent-emerald)' }}
                      >
                        {fmtNum(Math.round(compound.finalAmount), 0)} €
                      </p>
                      <p
                        className="font-mono-num mt-0.5 text-[11px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        +{fmtNum(Math.round(compound.totalGain), 0)} € ganancia
                      </p>
                    </div>
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Se duplica en
                      </p>
                      <p
                        className="font-mono-num mt-1 text-lg font-bold"
                        style={{ color: 'var(--accent-amber)' }}
                      >
                        ~{fmtNum(rule72.rule72Years, 1)} a
                      </p>
                      <p
                        className="font-mono-num mt-0.5 text-[11px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Exacto: {fmtNum(rule72.exactYears, 2)} a
                      </p>
                    </div>
                  </div>

                  <MentalStepsBox
                    title="Regla del 72"
                    steps={rule72.shortcutSteps}
                    accent="var(--accent-amber)"
                  />
                </div>

                <div className="min-w-0 space-y-4 lg:col-span-8">
                  <div className="liquid-glass-inset min-w-0 rounded-[24px] p-3.5 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p
                        className="text-[11px] font-semibold tracking-[0.12em] uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Curva de crecimiento: Compuesto vs Simple
                      </p>
                      <div
                        className="flex flex-wrap items-center gap-3.5 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent-emerald)' }}
                          />
                          Compuesto
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-0.5 w-4"
                            style={{ backgroundColor: 'var(--accent-cyan)' }}
                          />
                          Simple
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent-amber)' }}
                          />
                          Regla 72
                        </span>
                      </div>
                    </div>

                    <div className="w-full overflow-hidden">
                      <svg
                        viewBox={`0 0 ${chartW} ${chartH}`}
                        className="h-auto w-full"
                        role="img"
                        aria-label="Curva comparativa de interés compuesto frente a interés simple con marcador de duplicación de la regla del 72"
                      >
                        <defs>
                          <linearGradient id="compoundGradGlass" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--accent-emerald)" stopOpacity="0.24" />
                            <stop offset="100%" stopColor="var(--accent-emerald)" stopOpacity="0.01" />
                          </linearGradient>
                        </defs>

                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                          const val = maxVal * t;
                          const y = yForAmount(val);
                          return (
                            <g key={t}>
                              <line
                                x1={padL}
                                x2={chartW - padR}
                                y1={y}
                                y2={y}
                                stroke="var(--border-subtle)"
                                strokeDasharray={t === 0 ? undefined : '4 4'}
                              />
                              <text
                                x={padL - 8}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="var(--text-muted)"
                                className="font-mono-num"
                              >
                                {val >= 1000 ? `${fmtNum(val / 1000, 1)}k` : Math.round(val)}
                              </text>
                            </g>
                          );
                        })}

                        {doubleLineInRange && (
                          <g>
                            <line
                              x1={padL}
                              x2={chartW - padR}
                              y1={yForAmount(principal * 2)}
                              y2={yForAmount(principal * 2)}
                              stroke="var(--accent-amber)"
                              strokeWidth="1.2"
                              strokeDasharray="5 4"
                              opacity={0.55}
                            />
                            <line
                              x1={xForYear(rule72.rule72Years)}
                              x2={xForYear(rule72.rule72Years)}
                              y1={padT}
                              y2={padT + plotH}
                              stroke="var(--accent-amber)"
                              strokeWidth="1.4"
                              strokeDasharray="5 4"
                              opacity={0.75}
                            />
                            <circle
                              cx={xForYear(rule72.rule72Years)}
                              cy={yForAmount(principal * 2)}
                              r={6}
                              fill="var(--accent-amber)"
                              stroke="var(--bg-canvas)"
                              strokeWidth="2"
                            />
                            {(() => {
                              const labelText = `×2 en ~${fmtNum(rule72.rule72Years, 1)} a`;
                              const badgeW = Math.max(88, labelText.length * 6.8 + 16);
                              const markerX = xForYear(rule72.rule72Years);
                              const fitsRight = markerX + 10 + badgeW <= chartW - padR - 4;
                              const bx = fitsRight
                                ? markerX + 10
                                : Math.max(padL + 6, markerX - 10 - badgeW);
                              const by = Math.max(padT + 4, yForAmount(principal * 2) - 34);
                              return (
                                <g>
                                  <rect
                                    x={bx}
                                    y={by}
                                    width={badgeW}
                                    height={21}
                                    rx={10.5}
                                    fill="var(--bg-surface-strong)"
                                    stroke="var(--accent-amber)"
                                    strokeWidth="1.1"
                                  />
                                  <text
                                    x={bx + badgeW / 2}
                                    y={by + 14}
                                    textAnchor="middle"
                                    fontSize="10"
                                    fontWeight="700"
                                    fill="var(--accent-amber)"
                                    className="font-mono-num"
                                  >
                                    {labelText}
                                  </text>
                                </g>
                              );
                            })()}
                          </g>
                        )}

                        {compoundAreaPath && (
                          <path d={compoundAreaPath} fill="url(#compoundGradGlass)" />
                        )}
                        <path
                          d={simplePath}
                          fill="none"
                          stroke="var(--accent-cyan)"
                          strokeWidth="2.1"
                          strokeDasharray="6 4"
                        />
                        <path
                          d={compoundPath}
                          fill="none"
                          stroke="var(--accent-emerald)"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />

                        {compound.points
                          .filter(
                            (pt, idx) =>
                              idx === 0 ||
                              idx === compound.points.length - 1 ||
                              pt.year % Math.max(2, Math.ceil(years / 6)) === 0,
                          )
                          .map((pt) => (
                            <text
                              key={`x_${pt.year}`}
                              x={xForYear(pt.year)}
                              y={chartH - 14}
                              textAnchor="middle"
                              fontSize="10"
                              fill="var(--text-muted)"
                              className="font-mono-num"
                            >
                              A{pt.year}
                            </text>
                          ))}

                        {compound.points.map((pt) => {
                          const slot = plotW / Math.max(1, compound.points.length - 1);
                          const x = xForYear(pt.year);
                          const isHovered = hoveredYear === pt.year;
                          return (
                            <g
                              key={`hit_${pt.year}`}
                              onMouseEnter={() => setHoveredYear(pt.year)}
                              onMouseLeave={() => setHoveredYear(null)}
                              className="cursor-crosshair"
                            >
                              <rect
                                x={x - slot / 2}
                                y={padT}
                                width={Math.max(10, slot)}
                                height={plotH}
                                fill="transparent"
                              />
                              {isHovered && (
                                <>
                                  <line
                                    x1={x}
                                    x2={x}
                                    y1={padT}
                                    y2={padT + plotH}
                                    stroke="var(--text-muted)"
                                    strokeWidth="1"
                                    strokeDasharray="3 3"
                                  />
                                  <circle
                                    cx={x}
                                    cy={yForAmount(pt.compound)}
                                    r={5}
                                    fill="var(--accent-emerald)"
                                    stroke="var(--bg-canvas)"
                                    strokeWidth="2"
                                  />
                                  <circle
                                    cx={x}
                                    cy={yForAmount(pt.simple)}
                                    r={4.5}
                                    fill="var(--accent-cyan)"
                                    stroke="var(--bg-canvas)"
                                    strokeWidth="2"
                                  />
                                </>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    <div
                      className="liquid-glass mt-3 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {hoveredPoint ? (
                        <>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Año {hoveredPoint.year}
                          </span>
                          <span className="font-mono-num">
                            Compuesto:{' '}
                            <strong style={{ color: 'var(--accent-emerald)' }}>
                              {fmtMoney(hoveredPoint.compound)} €
                            </strong>{' '}
                            · Simple:{' '}
                            <strong style={{ color: 'var(--accent-cyan)' }}>
                              {fmtMoney(hoveredPoint.simple)} €
                            </strong>{' '}
                            · Ventaja exponencial: +
                            {fmtMoney(hoveredPoint.compound - hoveredPoint.simple)} €
                          </span>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>
                          Desliza el cursor sobre la gráfica para comparar año a año el interés
                          compuesto frente al simple.
                        </span>
                      )}
                    </div>
                  </div>

                  <MentalStepsBox steps={compound.shortcutSteps} accent="var(--accent-emerald)" />
                </div>
              </div>
            )}

            {/* 5. VIAJES, TIEMPO Y CONSUMO */}
            {activeCategory === 'travel' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-5 lg:col-span-5">
                  <SliderField
                    label="Distancia del viaje"
                    value={distanceKm}
                    min={20}
                    max={1200}
                    step={10}
                    display={`${distanceKm} km`}
                    accent="var(--accent-cyan)"
                    onChange={setDistanceKm}
                  />
                  <SliderField
                    label="Velocidad media"
                    value={speedKmh}
                    min={30}
                    max={140}
                    step={5}
                    display={`${speedKmh} km/h`}
                    accent="var(--accent-amber)"
                    onChange={setSpeedKmh}
                  />
                  <SliderField
                    label="Consumo medio"
                    value={consumption}
                    min={3}
                    max={14}
                    step={0.2}
                    display={`${fmtNum(consumption, 1)} L/100km`}
                    accent="var(--accent-violet)"
                    onChange={setConsumption}
                  />
                  <SliderField
                    label="Precio del combustible"
                    value={fuelPrice}
                    min={1.0}
                    max={2.6}
                    step={0.05}
                    display={`${fmtMoney(fuelPrice)} €/L`}
                    accent="var(--accent-emerald)"
                    onChange={setFuelPrice}
                  />
                </div>

                <div className="min-w-0 space-y-4 lg:col-span-7">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Duración estimada
                      </p>
                      <p
                        className="font-mono-num mt-1 text-2xl font-bold"
                        style={{ color: 'var(--accent-amber)' }}
                      >
                        {trip.formattedDuration}
                      </p>
                    </div>
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Combustible
                      </p>
                      <p
                        className="font-mono-num mt-1 text-2xl font-bold"
                        style={{ color: 'var(--accent-cyan)' }}
                      >
                        {fmtNum(trip.litersNeeded, 1)} L
                      </p>
                    </div>
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-[11px] font-medium uppercase" style={{ color: 'var(--text-muted)' }}>
                        Coste estimado
                      </p>
                      <p
                        className="font-mono-num mt-1 text-2xl font-bold"
                        style={{ color: 'var(--accent-emerald)' }}
                      >
                        {fmtMoney(trip.fuelCost)} €
                      </p>
                    </div>
                  </div>

                  <div className="liquid-glass-inset rounded-[24px] p-4.5">
                    <p
                      className="mb-3 text-[11px] font-semibold tracking-[0.12em] uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Indicadores visuales del trayecto
                    </p>
                    <svg
                      viewBox="0 0 600 120"
                      className="h-auto w-full"
                      role="img"
                      aria-label="Barras visuales de duración del viaje y coste de combustible"
                    >
                      {(() => {
                        const totalMinutes = trip.hours * 60 + trip.minutes;
                        const timePct = Math.min(100, (totalMinutes / 720) * 100);
                        const costPct = Math.min(100, (trip.fuelCost / 200) * 100);
                        return (
                          <g>
                            <text
                              x={0}
                              y={18}
                              fontSize="12"
                              fontWeight="600"
                              fill="var(--text-secondary)"
                            >
                              Tiempo en ruta (referencia 12 h)
                            </text>
                            <text
                              x={600}
                              y={18}
                              textAnchor="end"
                              fontSize="12"
                              fontWeight="700"
                              fill="var(--accent-amber)"
                              className="font-mono-num"
                            >
                              {trip.formattedDuration} ({totalMinutes} min)
                            </text>
                            <rect
                              x={0}
                              y={27}
                              width={600}
                              height={18}
                              rx={9}
                              fill="var(--border-subtle)"
                            />
                            <rect
                              x={0}
                              y={27}
                              width={Math.max(10, (timePct / 100) * 600)}
                              height={18}
                              rx={9}
                              fill="var(--accent-amber)"
                              opacity={0.85}
                            />

                            <text
                              x={0}
                              y={76}
                              fontSize="12"
                              fontWeight="600"
                              fill="var(--text-secondary)"
                            >
                              Coste en combustible (referencia 200 €)
                            </text>
                            <text
                              x={600}
                              y={76}
                              textAnchor="end"
                              fontSize="12"
                              fontWeight="700"
                              fill="var(--accent-emerald)"
                              className="font-mono-num"
                            >
                              {fmtMoney(trip.fuelCost)} € · Ida y vuelta:{' '}
                              {fmtMoney(trip.fuelCost * 2)} €
                            </text>
                            <rect
                              x={0}
                              y={85}
                              width={600}
                              height={18}
                              rx={9}
                              fill="var(--border-subtle)"
                            />
                            <rect
                              x={0}
                              y={85}
                              width={Math.max(10, (costPct / 100) * 600)}
                              height={18}
                              rx={9}
                              fill="var(--accent-emerald)"
                              opacity={0.85}
                            />
                          </g>
                        );
                      })()}
                    </svg>
                  </div>

                  <MentalStepsBox steps={trip.shortcutSteps} accent="var(--accent-cyan)" />
                </div>
              </div>
            )}

            {/* 6. ESCALAS DE COCINA */}
            {activeCategory === 'kitchen' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-5 lg:col-span-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Receta original
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setOrigServings((n) => Math.max(1, n - 1))}
                          className="liquid-glass-pill h-8 w-8 rounded-full font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          −
                        </button>
                        <span
                          className="font-mono-num text-xl font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {origServings}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOrigServings((n) => Math.min(24, n + 1))}
                          className="liquid-glass-pill h-8 w-8 rounded-full font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          +
                        </button>
                      </div>
                      <p
                        className="mt-1.5 text-center text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        comensales
                      </p>
                    </div>

                    <div className="liquid-glass-inset rounded-[22px] p-4">
                      <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Receta objetivo
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setTargetServings((n) => Math.max(1, n - 1))}
                          className="liquid-glass-pill h-8 w-8 rounded-full font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          −
                        </button>
                        <span
                          className="font-mono-num text-xl font-bold"
                          style={{ color: 'var(--accent-emerald)' }}
                        >
                          {targetServings}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTargetServings((n) => Math.min(36, n + 1))}
                          className="liquid-glass-pill h-8 w-8 rounded-full font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          +
                        </button>
                      </div>
                      <p
                        className="mt-1.5 text-center text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        comensales
                      </p>
                    </div>
                  </div>

                  <div
                    className="liquid-glass-inset flex items-center justify-between rounded-[22px] px-4.5 py-3.5"
                    style={{
                      backgroundColor: 'var(--accent-emerald-soft)',
                      borderColor:
                        'color-mix(in srgb, var(--accent-emerald) 32%, var(--border-subtle))',
                    }}
                  >
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      Multiplicador mental
                    </span>
                    <span
                      className="font-mono-num text-lg font-bold"
                      style={{ color: 'var(--accent-emerald)' }}
                    >
                      {formatScaleBadge(recipe.factor)}
                    </span>
                  </div>

                  <MentalStepsBox steps={recipe.shortcutSteps} accent="var(--accent-emerald)" />
                </div>

                <div className="min-w-0 space-y-4 lg:col-span-7">
                  {/* Móvil (< sm): tarjetas limpias apiladas */}
                  <div className="space-y-2.5 sm:hidden">
                    {ingredients.map((item, idx) => {
                      const scaledItem = recipe.scaled[idx];
                      return (
                        <div
                          key={`mob-${item.id}`}
                          className="liquid-glass-inset space-y-2.5 rounded-[22px] p-3.5"
                        >
                          <input
                            type="text"
                            aria-label={`Nombre del ingrediente ${item.name}`}
                            value={item.name}
                            onChange={(e) =>
                              setIngredients((prev) =>
                                prev.map((ing) =>
                                  ing.id === item.id ? { ...ing, name: e.target.value } : ing,
                                ),
                              )
                            }
                            className="liquid-glass min-h-[42px] w-full rounded-xl px-3 py-2 text-base font-medium outline-none"
                            style={{ color: 'var(--text-primary)' }}
                          />
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <input
                                type="number"
                                min={0.1}
                                step="any"
                                aria-label={`Cantidad de ${item.name}`}
                                value={item.amount}
                                onChange={(e) =>
                                  setIngredients((prev) =>
                                    prev.map((ing) =>
                                      ing.id === item.id
                                        ? {
                                            ...ing,
                                            amount: Math.max(0.1, Number(e.target.value) || 0.1),
                                          }
                                        : ing,
                                    ),
                                  )
                                }
                                className="font-mono-num liquid-glass min-h-[42px] w-20 rounded-xl px-2.5 py-2 text-base font-semibold outline-none"
                                style={{ color: 'var(--text-secondary)' }}
                              />
                              <span
                                className="text-xs font-medium"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {item.unit}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className="font-mono-num rounded-full px-3 py-1.5 text-sm font-bold"
                                style={{
                                  backgroundColor: 'var(--accent-emerald-soft)',
                                  color: 'var(--accent-emerald)',
                                }}
                              >
                                {fmtNum(scaledItem?.amount ?? item.amount * recipe.factor, 1)}{' '}
                                {item.unit}
                              </span>
                              <button
                                type="button"
                                aria-label={`Eliminar ${item.name}`}
                                onClick={() =>
                                  setIngredients((prev) =>
                                    prev.filter((ing) => ing.id !== item.id),
                                  )
                                }
                                className="liquid-glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet / Escritorio (sm+): tabla elegante */}
                  <div className="liquid-glass-inset hidden overflow-x-auto rounded-[24px] sm:block">
                    <table className="w-full text-left text-sm">
                      <thead
                        className="border-b text-[11px] uppercase"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <tr>
                          <th className="px-4 py-3 font-semibold">Ingrediente</th>
                          <th className="px-3 py-3 font-semibold">Original</th>
                          <th className="px-3 py-3 font-semibold">Escalado</th>
                          <th className="px-3 py-3 text-right font-semibold">Quitar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ingredients.map((item, idx) => {
                          const scaledItem = recipe.scaled[idx];
                          return (
                            <tr
                              key={item.id}
                              className="border-b last:border-b-0"
                              style={{ borderColor: 'var(--border-subtle)' }}
                            >
                              <td className="px-4 py-2.5">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) =>
                                    setIngredients((prev) =>
                                      prev.map((ing) =>
                                        ing.id === item.id
                                          ? { ...ing, name: e.target.value }
                                          : ing,
                                      ),
                                    )
                                  }
                                  className="min-h-[42px] w-full bg-transparent text-base font-medium outline-none sm:text-sm"
                                  style={{ color: 'var(--text-primary)' }}
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0.1}
                                    step="any"
                                    value={item.amount}
                                    onChange={(e) =>
                                      setIngredients((prev) =>
                                        prev.map((ing) =>
                                          ing.id === item.id
                                            ? {
                                                ...ing,
                                                amount: Math.max(
                                                  0.1,
                                                  Number(e.target.value) || 0.1,
                                                ),
                                              }
                                            : ing,
                                        ),
                                      )
                                    }
                                    className="font-mono-num liquid-glass min-h-[42px] w-20 rounded-xl px-2.5 py-1.5 text-base outline-none sm:w-16 sm:text-sm"
                                    style={{ color: 'var(--text-secondary)' }}
                                  />
                                  <span
                                    className="text-xs"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    {item.unit}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className="font-mono-num rounded-full px-3 py-1 text-xs font-bold"
                                  style={{
                                    backgroundColor: 'var(--accent-emerald-soft)',
                                    color: 'var(--accent-emerald)',
                                  }}
                                >
                                  {fmtNum(scaledItem?.amount ?? item.amount * recipe.factor, 1)}{' '}
                                  {item.unit}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <button
                                  type="button"
                                  aria-label={`Eliminar ${item.name}`}
                                  onClick={() =>
                                    setIngredients((prev) =>
                                      prev.filter((ing) => ing.id !== item.id),
                                    )
                                  }
                                  className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Añadir ingrediente */}
                  <div className="liquid-glass-inset flex flex-wrap items-center gap-2 rounded-[22px] p-3">
                    <input
                      type="text"
                      placeholder="Nuevo ingrediente..."
                      value={newIngName}
                      onChange={(e) => setNewIngName(e.target.value)}
                      className="liquid-glass min-h-[42px] w-full min-w-0 rounded-full px-4 py-2 text-base outline-none sm:w-auto sm:flex-1 sm:text-sm"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <input
                      type="number"
                      min={0.1}
                      step="any"
                      value={newIngAmount}
                      onChange={(e) => setNewIngAmount(e.target.value)}
                      className="font-mono-num liquid-glass min-h-[42px] w-24 rounded-full px-3 py-2 text-base outline-none sm:w-20 sm:text-sm"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <input
                      type="text"
                      value={newIngUnit}
                      onChange={(e) => setNewIngUnit(e.target.value)}
                      className="liquid-glass min-h-[42px] w-16 rounded-full px-3 py-2 text-base outline-none sm:text-sm"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <button
                      type="button"
                      onClick={handleAddIngredient}
                      className="liquid-glass-pill inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-emerald-soft)',
                        borderColor:
                          'color-mix(in srgb, var(--accent-emerald) 38%, var(--glass-edge))',
                        color: 'var(--accent-emerald)',
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* PESTAÑA: RETOS DEL DÍA A DÍA (100% procedural e infinito) */
        <div className="space-y-6">
          <section className="liquid-glass-strong flex flex-wrap items-center justify-between gap-4 rounded-[30px] p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  border: '1px solid color-mix(in srgb, var(--accent-amber) 24%, transparent)',
                  color: 'var(--accent-amber)',
                }}
              >
                <Shuffle className="h-5.5 w-5.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    className="font-display text-xl font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Retos procedurales del día a día
                  </h2>
                  <span
                    className="font-mono-num liquid-glass-pill rounded-full px-3 py-0.5 text-xs font-semibold"
                    style={{
                      color: 'var(--accent-cyan)',
                      borderColor: 'color-mix(in srgb, var(--accent-cyan) 34%, var(--glass-edge))',
                    }}
                  >
                    Lote #{batchNumber}
                  </span>
                </div>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Generación infinita con valores aleatorios nuevos en cada lote (+30 XP por acierto).{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--accent-emerald)' }}>
                    {batchSolvedCount}/{challenges.length}
                  </strong>{' '}
                  resueltos en este lote ·{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {state.everydayChallengesCompleted}
                  </strong>{' '}
                  acumulados.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegenerateChallenges}
              className="liquid-glass-pill inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--accent-cyan-soft)',
                borderColor: 'color-mix(in srgb, var(--accent-cyan) 42%, var(--glass-edge))',
                color: 'var(--accent-cyan)',
              }}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Generar 12 retos nuevos</span>
            </button>
          </section>

          {/* Filtro por categoría: Todas + 6 categorías */}
          <nav
            aria-label="Filtrar retos por categoría"
            className="no-scrollbar flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            <button
              type="button"
              onClick={() => setChallengeCategoryFilter('all')}
              className={`liquid-glass-pill inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                challengeCategoryFilter === 'all' ? '' : 'opacity-80 hover:opacity-100'
              }`}
              style={{
                backgroundColor:
                  challengeCategoryFilter === 'all' ? 'var(--accent-cyan-soft)' : undefined,
                borderColor:
                  challengeCategoryFilter === 'all'
                    ? 'color-mix(in srgb, var(--accent-cyan) 42%, var(--glass-edge))'
                    : 'var(--glass-edge)',
                color:
                  challengeCategoryFilter === 'all'
                    ? 'var(--accent-cyan)'
                    : 'var(--text-secondary)',
              }}
            >
              Todas <span className="font-mono-num ml-1 opacity-75">{challenges.length}</span>
            </button>

            {EVERYDAY_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.id];
              const active = challengeCategoryFilter === cat.id;
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setChallengeCategoryFilter(cat.id)}
                  className={`liquid-glass-pill inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active ? '' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: active
                      ? `color-mix(in srgb, ${cat.color} 13%, transparent)`
                      : undefined,
                    borderColor: active
                      ? `color-mix(in srgb, ${cat.color} 42%, var(--glass-edge))`
                      : 'var(--glass-edge)',
                    color: active ? cat.color : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.title}</span>
                  <span className="font-mono-num opacity-75">{count}</span>
                </button>
              );
            })}
          </nav>

          {/* Cuadrícula de retos */}
          {filteredChallenges.length === 0 ? (
            <div className="liquid-glass-inset rounded-[28px] p-8 text-center">
              <p className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                No hay retos de esta categoría en el Lote #{batchNumber}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Cambia el filtro o genera un nuevo lote de 12 retos aleatorios.
              </p>
            </div>
          ) : (
            <div key={`batch-${batchNumber}`} className="anim-slide grid gap-4 md:grid-cols-2">
              {filteredChallenges.map((challenge) => {
                const catMeta =
                  EVERYDAY_CATEGORIES.find((c) => c.id === challenge.category) ??
                  EVERYDAY_CATEGORIES[0];
                const Icon = CATEGORY_ICON_MAP[challenge.category] ?? Percent;
                const result = results[challenge.id];
                const showHint = Boolean(hintsOpen[challenge.id]);

                return (
                  <article
                    key={challenge.id}
                    className="liquid-glass flex min-w-0 flex-col justify-between rounded-[28px] p-4 sm:p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${catMeta.color} 12%, transparent)`,
                            border: `1px solid color-mix(in srgb, ${catMeta.color} 26%, transparent)`,
                            color: catMeta.color,
                          }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{catMeta.title}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setHintsOpen((prev) => ({
                              ...prev,
                              [challenge.id]: !prev[challenge.id],
                            }))
                          }
                          className="liquid-glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>{showHint ? 'Ocultar pista' : 'Ver pista'}</span>
                        </button>
                      </div>

                      <p
                        className="mt-3.5 text-[15px] leading-relaxed font-medium"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {challenge.prompt}
                      </p>

                      {showHint && (
                        <div
                          className="liquid-glass-inset mt-3 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
                          style={{
                            backgroundColor: 'var(--accent-amber-soft)',
                            borderColor:
                              'color-mix(in srgb, var(--accent-amber) 28%, var(--border-subtle))',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <strong style={{ color: 'var(--accent-amber)' }}>Pista:</strong>{' '}
                          {challenge.hint}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-3">
                      <form
                        className="flex items-center gap-2.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCheckChallenge(challenge);
                        }}
                      >
                        <div className="relative min-w-0 flex-1">
                          <input
                            type="number"
                            step="any"
                            inputMode="decimal"
                            placeholder="Tu respuesta..."
                            value={answers[challenge.id] ?? ''}
                            onChange={(e) =>
                              setAnswers((prev) => ({ ...prev, [challenge.id]: e.target.value }))
                            }
                            className="font-mono-num liquid-glass-inset min-h-[42px] w-full rounded-full py-2.5 pr-16 pl-4 text-base font-semibold outline-none sm:text-sm"
                            style={{ color: 'var(--text-primary)' }}
                          />
                          {challenge.unit && (
                            <span
                              className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs font-semibold"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {challenge.unit}
                            </span>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="liquid-glass-pill min-h-[42px] shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold sm:px-4.5"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${catMeta.color} 15%, transparent)`,
                            borderColor: `color-mix(in srgb, ${catMeta.color} 40%, var(--glass-edge))`,
                            color: catMeta.color,
                          }}
                        >
                          Comprobar
                        </button>
                      </form>

                      {result && (
                        <div
                          className="liquid-glass-inset rounded-2xl p-3.5 text-xs leading-relaxed"
                          style={{
                            backgroundColor: result.isCorrect
                              ? 'var(--accent-emerald-soft)'
                              : 'var(--accent-rose-soft)',
                            borderColor: result.isCorrect
                              ? 'color-mix(in srgb, var(--accent-emerald) 34%, var(--border-subtle))'
                              : 'color-mix(in srgb, var(--accent-rose) 34%, var(--border-subtle))',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                            <span className="inline-flex items-center gap-1.5">
                              {result.isCorrect ? (
                                <>
                                  <CheckCircle2
                                    className="h-4 w-4 shrink-0"
                                    style={{ color: 'var(--accent-emerald)' }}
                                  />
                                  <span style={{ color: 'var(--accent-emerald)' }}>
                                    ¡Exacto! {fmtNum(challenge.answer, 2)} {challenge.unit}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <XCircle
                                    className="h-4 w-4 shrink-0"
                                    style={{ color: 'var(--accent-rose)' }}
                                  />
                                  <span style={{ color: 'var(--accent-rose)' }}>
                                    Casi. Correcto: {fmtNum(challenge.answer, 2)} {challenge.unit}
                                  </span>
                                </>
                              )}
                            </span>
                            {result.isCorrect && result.awarded && (
                              <span
                                className="font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: 'var(--accent-emerald-soft)',
                                  border:
                                    '1px solid color-mix(in srgb, var(--accent-emerald) 32%, transparent)',
                                  color: 'var(--accent-emerald)',
                                }}
                              >
                                +30 XP
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                            <strong>Atajo mental:</strong> {challenge.shortcutExplanation}
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
