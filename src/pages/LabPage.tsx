import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Hammer,
  HelpCircle,
  Lightbulb,
  Maximize2,
  PlayCircle,
  RotateCcw,
  Search,
  Shuffle,
  Swords,
  X,
  XCircle,
} from 'lucide-react';
import {
  METHODS,
  PILLARS,
  buildStepCheckpoints,
  generateRandomInputsForMethod,
  getMethodById,
  getMethodTipsAndFormula,
  getPillarById,
} from '../engine';
import { VisualizerRenderer } from '../visualizers/VisualizerRenderer';
import type {
  MethodId,
  MethodInputs,
  MethodInputSpec,
  PillarId,
  StepCheckpoint,
} from '../types/math';
import { useProgressStore } from '../store/useProgressStore';
import { MethodCard } from '../components/MethodCard';
import { SchoolComparisonCard } from '../components/SchoolComparisonCard';
import { StepPlayer, type PlaybackSpeed } from '../components/StepPlayer';

interface LabPageProps {
  selectedMethodId: MethodId | null;
  onSelectMethod: (methodId: MethodId) => void;
  onPracticeInDojo: (methodId: MethodId) => void;
}

function getDefaultInputs(methodId: MethodId): MethodInputs {
  const method = getMethodById(methodId) ?? METHODS[0];
  const base: MethodInputs = { a: 0, b: 0 };
  for (const spec of method.inputSpecs) {
    base[spec.key] = spec.defaultValue;
  }
  return base;
}

function clampValue(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function parseCheckpointInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/%$/, '').replace(',', '.');
  if (!cleaned) return null;
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return null;
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function readPendingInputs(methodId: MethodId): MethodInputs | null {
  try {
    const raw = window.sessionStorage.getItem('numera_lab_inputs');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { methodId?: MethodId; inputs?: MethodInputs };
    if (parsed.methodId === methodId && parsed.inputs && typeof parsed.inputs === 'object') {
      window.sessionStorage.removeItem('numera_lab_inputs');
      return { ...getDefaultInputs(methodId), ...parsed.inputs };
    }
  } catch {
    // Ignore storage failures
  }
  return null;
}

export const LabPage: React.FC<LabPageProps> = ({
  selectedMethodId,
  onSelectMethod,
  onPracticeInDojo,
}) => {
  const { state, markLabVisited } = useProgressStore();

  const activeMethodId: MethodId = selectedMethodId ?? METHODS[0].id;
  const activeMethod = useMemo(
    () => getMethodById(activeMethodId) ?? METHODS[0],
    [activeMethodId]
  );
  const activePillar = useMemo(
    () => getPillarById(activeMethod.pillar) ?? PILLARS[0],
    [activeMethod.pillar]
  );

  const [pillarFilter, setPillarFilter] = useState<'all' | PillarId>(() => {
    try {
      const saved = window.sessionStorage.getItem('numera_lab_pillar');
      if (saved && PILLARS.some((p) => p.id === saved)) {
        window.sessionStorage.removeItem('numera_lab_pillar');
        return saved as PillarId;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'all';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [mobilePickerOpen, setMobilePickerOpen] = useState(false);
  const [zoomDiagramOpen, setZoomDiagramOpen] = useState(false);
  const [zoomFitWidth, setZoomFitWidth] = useState(false);
  const [inputsState, setInputsState] = useState<{ methodId: MethodId; inputs: MethodInputs }>(() => ({
    methodId: activeMethod.id,
    inputs: readPendingInputs(activeMethod.id) ?? getDefaultInputs(activeMethod.id),
  }));
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [labMode, setLabMode] = useState<'explore' | 'build'>('explore');
  const [buildCursor, setBuildCursor] = useState(0);
  const [buildCompleted, setBuildCompleted] = useState<number[]>([]);
  const [buildInput, setBuildInput] = useState('');
  const [buildShowHint, setBuildShowHint] = useState(false);
  const [buildFeedback, setBuildFeedback] = useState<null | {
    correct: boolean;
    message: string;
  }>(null);
  const buildTimerRef = useRef<number | null>(null);

  const inputs = useMemo(
    () => (inputsState.methodId === activeMethod.id ? inputsState.inputs : getDefaultInputs(activeMethod.id)),
    [inputsState, activeMethod.id]
  );

  const resetBuildState = () => {
    if (buildTimerRef.current !== null) {
      window.clearTimeout(buildTimerRef.current);
      buildTimerRef.current = null;
    }
    setBuildCursor(0);
    setBuildCompleted([]);
    setBuildInput('');
    setBuildShowHint(false);
    setBuildFeedback(null);
  };

  useEffect(() => {
    return () => {
      if (buildTimerRef.current !== null) {
        window.clearTimeout(buildTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mobilePickerOpen && !zoomDiagramOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobilePickerOpen(false);
        setZoomDiagramOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobilePickerOpen, zoomDiagramOpen]);

  useEffect(() => {
    const pending = readPendingInputs(activeMethod.id);
    setInputsState({
      methodId: activeMethod.id,
      inputs: pending ?? getDefaultInputs(activeMethod.id),
    });
    setActiveStep(0);
    setIsPlaying(false);
    resetBuildState();
    markLabVisited(activeMethod.id);
  }, [activeMethod.id, markLabVisited]);

  const filteredMethods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return METHODS.filter((m) => {
      if (pillarFilter !== 'all' && m.pillar !== pillarFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.tagline.toLowerCase().includes(q)
      );
    });
  }, [pillarFilter, searchQuery]);

  const trace = useMemo(() => activeMethod.solve(inputs), [activeMethod, inputs]);
  const checkpoints = useMemo(() => buildStepCheckpoints(trace), [trace]);
  const tipsAndFormula = useMemo(
    () => getMethodTipsAndFormula(activeMethod.id),
    [activeMethod.id]
  );

  const safeBuildCursor = Math.min(buildCursor, Math.max(0, checkpoints.length - 1));
  const currentCheckpoint = checkpoints[safeBuildCursor] ?? null;
  const allCheckpointsDone =
    checkpoints.length > 0 && buildCompleted.length >= checkpoints.length;

  useEffect(() => {
    if (labMode === 'build' && currentCheckpoint) {
      setIsPlaying(false);
      setActiveStep(
        Math.min(Math.max(0, currentCheckpoint.stepIndex), Math.max(0, trace.steps.length - 1))
      );
    }
  }, [labMode, currentCheckpoint, trace.steps.length]);

  useEffect(() => {
    if (activeStep >= trace.steps.length) {
      setActiveStep(Math.max(0, trace.steps.length - 1));
    }
  }, [activeStep, trace.steps.length]);

  const handleCheckBuildAnswer = (submitted: number) => {
    if (!currentCheckpoint) return;
    const tol = Math.max(0.001, currentCheckpoint.tolerance);
    const isCorrect = Math.abs(submitted - currentCheckpoint.expectedValue) <= tol;

    if (isCorrect) {
      setBuildCompleted((prev) =>
        prev.includes(safeBuildCursor) ? prev : [...prev, safeBuildCursor]
      );
      setBuildFeedback({
        correct: true,
        message:
          safeBuildCursor < checkpoints.length - 1
            ? 'Correcto. Has desbloqueado el siguiente paso visual.'
            : 'Completaste todos los pasos de esta operación.',
      });
      setBuildShowHint(false);
      setBuildInput('');
      if (safeBuildCursor < checkpoints.length - 1) {
        const nextIdx = safeBuildCursor + 1;
        if (buildTimerRef.current !== null) {
          window.clearTimeout(buildTimerRef.current);
        }
        buildTimerRef.current = window.setTimeout(() => {
          buildTimerRef.current = null;
          setBuildCursor(nextIdx);
          setBuildFeedback(null);
        }, 550);
      }
    } else {
      setBuildFeedback({
        correct: false,
        message: 'Aún no coincide. Revisa el diagrama o despliega la pista para orientarte.',
      });
    }
  };

  const handleBuildFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCheckpointInput(buildInput);
    if (parsed === null) return;
    handleCheckBuildAnswer(parsed);
  };

  const handleInputChange = (key: MethodInputSpec['key'], nextValue: number) => {
    const spec = activeMethod.inputSpecs.find((s) => s.key === key);
    const clamped = spec ? clampValue(nextValue, spec.min, spec.max) : nextValue;
    setInputsState((prev) => {
      const base = prev.methodId === activeMethod.id ? prev.inputs : getDefaultInputs(activeMethod.id);
      return { methodId: activeMethod.id, inputs: { ...base, [key]: clamped } };
    });
    setActiveStep(0);
    setIsPlaying(false);
    resetBuildState();
  };

  const handleApplyPreset = (presetInputs: MethodInputs) => {
    setInputsState({
      methodId: activeMethod.id,
      inputs: { ...getDefaultInputs(activeMethod.id), ...presetInputs },
    });
    setActiveStep(0);
    setIsPlaying(false);
    resetBuildState();
  };

  const handleRandomize = () => {
    const generated = generateRandomInputsForMethod(activeMethod.id);
    setInputsState({
      methodId: activeMethod.id,
      inputs: { ...getDefaultInputs(activeMethod.id), ...generated },
    });
    setActiveStep(0);
    setIsPlaying(false);
    resetBuildState();
  };

  const handleSelectMethod = (id: MethodId) => {
    onSelectMethod(id);
    setMobilePickerOpen(false);
    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const inputGridCols =
    activeMethod.inputSpecs.length === 1
      ? 'grid-cols-1'
      : activeMethod.inputSpecs.length === 3
      ? 'sm:grid-cols-3'
      : 'sm:grid-cols-2';

  return (
    <div className="space-y-6 anim-slide">
      {/* Header + Search */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 px-1">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Laboratorio Visual
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {METHODS.length} métodos paso a paso
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar método..."
              aria-label="Buscar método en el laboratorio"
              className="liquid-glass-inset w-full h-[42px] min-h-[42px] pl-10 pr-4 rounded-full text-base sm:text-sm outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* Liquid Glass Pillar Pills: 1-row horizontal scroll on mobile, wrapped on sm+ */}
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 pb-0.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setPillarFilter('all')}
            className="min-h-[38px] h-9 px-4 rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer"
            style={{
              backgroundColor: pillarFilter === 'all' ? 'var(--accent-cyan)' : 'var(--bg-surface)',
              color: pillarFilter === 'all' ? '#ffffff' : 'var(--text-secondary)',
              border: pillarFilter === 'all' ? '1px solid transparent' : '1px solid var(--glass-edge)',
              boxShadow: 'var(--glass-shadow-pill)',
              backdropFilter: 'blur(20px)',
            }}
          >
            Todos ({METHODS.length})
          </button>
          {PILLARS.map((pillar) => {
            const active = pillarFilter === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setPillarFilter(pillar.id)}
                className="min-h-[38px] h-9 px-4 rounded-full text-xs font-medium shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer"
                style={{
                  backgroundColor: active
                    ? `color-mix(in srgb, ${pillar.color} 15%, var(--bg-surface-strong))`
                    : 'var(--bg-surface)',
                  border: active
                    ? `1px solid color-mix(in srgb, ${pillar.color} 40%, transparent)`
                    : '1px solid var(--glass-edge)',
                  color: active ? pillar.color : 'var(--text-secondary)',
                  boxShadow: 'var(--glass-shadow-pill)',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: pillar.color }} />
                {pillar.title}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Two-Column Atelier Layout */}
      <div className="grid lg:grid-cols-[270px_1fr] gap-6 items-start min-w-0">
        {/* Desktop Method Rail */}
        <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-20 space-y-2.5 min-w-0">
          <div className="flex flex-col gap-2.5 max-h-[calc(100vh-120px)] overflow-y-auto pr-1 min-w-0">
            {filteredMethods.length === 0 ? (
              <div className="liquid-glass rounded-[22px] p-4 text-xs text-center w-full" style={{ color: 'var(--text-muted)' }}>
                Sin coincidencias para esa búsqueda.
              </div>
            ) : (
              filteredMethods.map((method) => {
                const pillar = getPillarById(method.pillar) ?? PILLARS[0];
                return (
                  <div key={method.id} className="min-w-0">
                    <MethodCard
                      method={method}
                      pillar={pillar}
                      progress={state.methodProgress[method.id]}
                      isSelected={method.id === activeMethod.id}
                      onOpen={handleSelectMethod}
                      compact
                    />
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Interactive Studio */}
        <div className="space-y-5 min-w-0">
          {/* Mobile Compact Method Selector Card (replaces 7768px horizontal strip) */}
          <button
            type="button"
            onClick={() => setMobilePickerOpen(true)}
            className="lg:hidden w-full liquid-glass rounded-[24px] p-4 flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform min-w-0"
            aria-label={`Cambiar método. Actual: ${activeMethod.name}`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: activePillar.color }}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activePillar.color }} />
                <span className="truncate">{activePillar.title}</span>
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span className="font-mono-num shrink-0" style={{ color: 'var(--text-muted)' }}>
                  Dif. {activeMethod.difficulty}/5
                </span>
              </div>
              <p
                className="font-display text-base font-semibold mt-0.5 leading-snug break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeMethod.shortName}
              </p>
            </div>

            <span
              className="liquid-glass-pill shrink-0 min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--accent-cyan)' }}
            >
              <span>Cambiar ({METHODS.length})</span>
              <ChevronDown className="w-4 h-4 shrink-0" />
            </span>
          </button>

          {/* Header + Parameter Controls */}
          <section className="liquid-glass rounded-[28px] p-5 sm:p-7 space-y-5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1 rounded-full"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${activePillar.color} 13%, transparent)`,
                      color: activePillar.color,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: activePillar.color }} />
                    {activePillar.title}
                  </span>
                  <span
                    className="liquid-glass-inset text-[11px] font-mono-num font-medium px-3 py-1 rounded-full"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Dif. {activeMethod.difficulty}/5
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {activeMethod.name}
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {activeMethod.tagline}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onPracticeInDojo(activeMethod.id)}
                className="h-10 px-5 rounded-full inline-flex items-center justify-center gap-2 text-xs font-semibold text-white shrink-0 transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: activePillar.color,
                  boxShadow: '0 6px 18px rgba(15, 23, 42, 0.12)',
                }}
              >
                <Swords className="w-3.5 h-3.5" />
                Practicar
              </button>
            </div>

            {/* Mental Trigger Note */}
            <div
              className="liquid-glass-inset rounded-[20px] px-4 py-3.5 flex items-start gap-2.5"
            >
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                <span className="font-semibold" style={{ color: 'var(--accent-amber)' }}>
                  Idea clave:{' '}
                </span>
                {activeMethod.mentalTrigger}
              </p>
            </div>

            {/* Dynamic 1–4 Input Specs + spec.options */}
            <div className="pt-4 border-t space-y-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className={`grid gap-5 ${inputGridCols}`}>
                {activeMethod.inputSpecs.map((spec) => {
                  const rawValue = inputs[spec.key];
                  const value = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : spec.defaultValue;

                  if (spec.options && spec.options.length > 0) {
                    return (
                      <div key={spec.key} className="space-y-2">
                        <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
                          {spec.label}
                        </label>
                        <div className="liquid-glass-inset rounded-[22px] sm:rounded-full p-1 flex items-center gap-1 flex-wrap sm:flex-nowrap">
                          {spec.options.map((opt) => {
                            const selected = value === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleInputChange(spec.key, opt.value)}
                                className="flex-1 min-w-[52px] min-h-[38px] px-2.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap"
                                style={{
                                  backgroundColor: selected ? 'var(--bg-surface-strong)' : 'transparent',
                                  color: selected ? activePillar.color : 'var(--text-secondary)',
                                  boxShadow: selected ? 'var(--glass-shadow-pill)' : 'none',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        {spec.hint && (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {spec.hint}
                          </p>
                        )}
                      </div>
                    );
                  }

                  const isLegacySquareToggle =
                    activeMethod.id === 'adv-squares-roots' &&
                    spec.key === 'b' &&
                    spec.min === 0 &&
                    spec.max === 1;

                  if (isLegacySquareToggle) {
                    const isSqrt = value === 1;
                    return (
                      <div key={spec.key} className="space-y-2">
                        <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
                          {spec.label}
                        </label>
                        <div className="liquid-glass-inset rounded-full p-1 grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => handleInputChange(spec.key, 0)}
                            className="min-h-[40px] rounded-full text-xs font-medium transition-all cursor-pointer"
                            style={{
                              backgroundColor: !isSqrt ? 'var(--bg-surface-strong)' : 'transparent',
                              color: !isSqrt ? activePillar.color : 'var(--text-secondary)',
                              boxShadow: !isSqrt ? 'var(--glass-shadow-pill)' : 'none',
                            }}
                          >
                            Cuadrado (n²)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInputChange(spec.key, 1)}
                            className="min-h-[40px] rounded-full text-xs font-medium transition-all cursor-pointer"
                            style={{
                              backgroundColor: isSqrt ? 'var(--bg-surface-strong)' : 'transparent',
                              color: isSqrt ? activePillar.color : 'var(--text-secondary)',
                              boxShadow: isSqrt ? 'var(--glass-shadow-pill)' : 'none',
                            }}
                          >
                            Raíz (√n)
                          </button>
                        </div>
                        {spec.hint && (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {spec.hint}
                          </p>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={spec.key} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`lab-input-${spec.key}`}
                          className="text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {spec.label}
                        </label>
                        <input
                          id={`lab-input-${spec.key}`}
                          type="number"
                          min={spec.min}
                          max={spec.max}
                          step={spec.step ?? 1}
                          value={value}
                          onChange={(e) => handleInputChange(spec.key, Number(e.target.value))}
                          className="liquid-glass-inset w-24 min-h-[42px] h-[42px] px-3 rounded-full font-mono-num text-base sm:text-sm font-semibold text-right outline-none shrink-0"
                          style={{ color: 'var(--text-primary)' }}
                        />
                      </div>
                      <input
                        type="range"
                        min={spec.min}
                        max={spec.max}
                        step={spec.step ?? 1}
                        value={value}
                        onChange={(e) => handleInputChange(spec.key, Number(e.target.value))}
                        className="w-full cursor-pointer"
                        aria-label={`Ajustar ${spec.label}`}
                      />
                      <div className="flex items-center justify-between font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        <span>{spec.min}</span>
                        <span>{spec.max}</span>
                      </div>
                      {spec.hint && (
                        <p className="text-[11px] leading-snug -mt-1" style={{ color: 'var(--text-muted)' }}>
                          {spec.hint}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Presets & Aleatorio Infinito */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium mr-1" style={{ color: 'var(--text-muted)' }}>
                    Ejemplos:
                  </span>
                  {activeMethod.presets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyPreset(preset.inputs)}
                      className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full font-mono-num text-xs font-medium cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleRandomize}
                  className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Shuffle className="w-3.5 h-3.5" style={{ color: activePillar.color }} />
                  Aleatorio Infinito
                </button>
              </div>
            </div>
          </section>

          {/* Optical Visual Stage */}
          <section className="liquid-glass rounded-[28px] p-4 sm:p-6 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <span
                className="font-mono-num text-lg sm:text-xl font-semibold break-words min-w-0"
                style={{ color: 'var(--text-primary)' }}
              >
                {trace.problemText}
              </span>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                  Resultado
                </span>
                <span
                  className="font-mono-num text-sm sm:text-base font-semibold px-3.5 py-1 rounded-full"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${activePillar.color} 13%, transparent)`,
                    color: activePillar.color,
                  }}
                >
                  {trace.formattedAnswer}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setZoomFitWidth(false);
                    setZoomDiagramOpen(true);
                  }}
                  aria-label="Ampliar diagrama"
                  title="Ampliar diagrama"
                  className="liquid-glass-pill h-10 w-10 min-h-[40px] min-w-[40px] rounded-full inline-flex items-center justify-center cursor-pointer shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="liquid-glass-inset rounded-3xl p-3 sm:p-6 min-h-[240px] sm:min-h-[280px] flex items-center justify-center min-w-0 overflow-x-auto">
              <div className="w-full min-w-0">
                <VisualizerRenderer
                  visual={trace.visual}
                  activeStep={activeStep}
                  totalSteps={trace.steps.length}
                  problemText={trace.problemText}
                />
              </div>
            </div>

            {trace.exactNote && (
              <p className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
                {trace.exactNote}
              </p>
            )}
          </section>

          {/* Segmented Mode Toggle: Explorar vs Construir paso a paso */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="liquid-glass-strong rounded-full p-1 inline-flex items-center gap-1 max-w-full"
              role="tablist"
              aria-label="Modo de estudio en el laboratorio"
            >
              <button
                type="button"
                role="tab"
                aria-selected={labMode === 'explore'}
                onClick={() => setLabMode('explore')}
                className="min-h-[40px] px-3.5 sm:px-4 rounded-full inline-flex items-center gap-1.5 sm:gap-2 text-xs font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: labMode === 'explore' ? 'var(--bg-surface-strong)' : 'transparent',
                  color: labMode === 'explore' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: labMode === 'explore' ? 'var(--glass-shadow-pill)' : 'none',
                }}
              >
                <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Explorar pasos</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={labMode === 'build'}
                onClick={() => {
                  setLabMode('build');
                  setIsPlaying(false);
                  if (currentCheckpoint) {
                    setActiveStep(
                      Math.min(
                        Math.max(0, currentCheckpoint.stepIndex),
                        Math.max(0, trace.steps.length - 1)
                      )
                    );
                  }
                }}
                className="min-h-[40px] px-3.5 sm:px-4 rounded-full inline-flex items-center gap-1.5 sm:gap-2 text-xs font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: labMode === 'build' ? 'var(--bg-surface-strong)' : 'transparent',
                  color: labMode === 'build' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: labMode === 'build' ? 'var(--glass-shadow-pill)' : 'none',
                }}
              >
                <Hammer className="w-3.5 h-3.5 shrink-0" />
                <span>Construir paso a paso</span>
              </button>
            </div>

            {labMode === 'build' && checkpoints.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {buildCompleted.length}/{checkpoints.length} desbloqueados
                </span>
                <button
                  type="button"
                  onClick={resetBuildState}
                  className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </button>
              </div>
            )}
          </div>

          {/* Step Player OR Interactive Build Panel */}
          {labMode === 'explore' ? (
            <StepPlayer
              steps={trace.steps}
              activeStep={activeStep}
              onStepChange={setActiveStep}
              isPlaying={isPlaying}
              onTogglePlay={() => setIsPlaying((prev) => !prev)}
              speed={speed}
              onSpeedChange={setSpeed}
              accentColor={activePillar.color}
            />
          ) : (
            <section className="liquid-glass rounded-[24px] p-5 sm:p-6 space-y-5 anim-slide">
              {checkpoints.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Este ejercicio se comprende mejor en modo guiado.
                  </p>
                  <button
                    type="button"
                    onClick={() => setLabMode('explore')}
                    className="min-h-[40px] px-4 rounded-full text-xs font-medium text-white cursor-pointer"
                    style={{ backgroundColor: activePillar.color }}
                  >
                    Ir a Explorar pasos
                  </button>
                </div>
              ) : (
                <>
                  {/* Checkpoint Progress Strip */}
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Progreso de construcción">
                    {checkpoints.map((cp: StepCheckpoint, idx: number) => {
                      const isDone = buildCompleted.includes(idx);
                      const isCurrent = idx === safeBuildCursor;
                      const unlocked = isDone || isCurrent || idx <= buildCompleted.length;
                      return (
                        <button
                          key={`${cp.stepIndex}-${idx}`}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            setBuildCursor(idx);
                            setBuildFeedback(null);
                            setBuildShowHint(false);
                            setBuildInput('');
                          }}
                          className="flex-1 h-1.5 rounded-full transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: isDone
                              ? 'var(--accent-emerald)'
                              : isCurrent
                              ? activePillar.color
                              : 'var(--border-strong)',
                            transform: isCurrent ? 'scaleY(1.35)' : 'scaleY(1)',
                          }}
                          aria-label={`Reto paso ${idx + 1}`}
                        />
                      );
                    })}
                  </div>

                  {allCheckpointsDone ? (
                    <div
                      className="rounded-[22px] p-6 text-center space-y-4"
                      style={{ backgroundColor: 'var(--accent-emerald-soft)' }}
                    >
                      <CheckCircle2 className="w-8 h-8 mx-auto" style={{ color: 'var(--accent-emerald)' }} />
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                          Construcción completada
                        </h3>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          Resultado final confirmado:{' '}
                          <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                            {trace.formattedAnswer}
                          </strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleRandomize}
                          className="h-10 px-5 rounded-full inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer"
                          style={{ backgroundColor: activePillar.color }}
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                          Otro ejemplo
                        </button>
                        <button
                          type="button"
                          onClick={() => onPracticeInDojo(activeMethod.id)}
                          className="liquid-glass-pill h-10 px-5 rounded-full inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          Practicar en el Dojo
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : currentCheckpoint ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1.5 max-w-2xl">
                          <span
                            className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${activePillar.color} 13%, transparent)`,
                              color: activePillar.color,
                            }}
                          >
                            Paso {safeBuildCursor + 1} de {checkpoints.length}
                          </span>
                          <h3 className="font-display text-lg font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                            {currentCheckpoint.question}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => setBuildShowHint((prev) => !prev)}
                          className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0"
                          style={{ color: buildShowHint ? 'var(--accent-amber)' : 'var(--text-secondary)' }}
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          {buildShowHint ? 'Ocultar pista' : 'Ver pista'}
                        </button>
                      </div>

                      {buildShowHint && (
                        <div className="liquid-glass-inset rounded-[18px] px-4 py-3 flex items-start gap-2.5 anim-slide">
                          <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
                          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {currentCheckpoint.hint}
                          </p>
                        </div>
                      )}

                      {currentCheckpoint.options && currentCheckpoint.options.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {currentCheckpoint.options.map((opt: number, idx: number) => (
                            <button
                              key={`${opt}-${idx}`}
                              type="button"
                              onClick={() => handleCheckBuildAnswer(opt)}
                              className="liquid-glass-pill h-12 px-4 rounded-full font-mono-num text-base font-semibold cursor-pointer hover:-translate-y-0.5 transition-all"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <form onSubmit={handleBuildFormSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-md min-w-0">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={buildInput}
                            onChange={(e) => setBuildInput(e.target.value)}
                            placeholder="Tu valor para este paso..."
                            aria-label="Respuesta del paso actual"
                            className="liquid-glass-inset w-full sm:flex-1 sm:min-w-0 min-h-[42px] h-12 shrink-0 px-4 rounded-full font-mono-num text-base sm:text-sm font-medium text-center outline-none"
                            style={{ color: 'var(--text-primary)' }}
                          />
                          <button
                            type="submit"
                            className="min-h-[42px] h-12 px-5 rounded-full text-xs font-semibold text-white cursor-pointer transition-transform active:scale-95 shrink-0"
                            style={{ backgroundColor: activePillar.color }}
                          >
                            Comprobar paso
                          </button>
                        </form>
                      )}

                      {buildFeedback && (
                        <div
                          className="rounded-[18px] px-4 py-3 flex items-center gap-2 text-xs sm:text-sm anim-slide"
                          style={{
                            backgroundColor: buildFeedback.correct
                              ? 'var(--accent-emerald-soft)'
                              : 'var(--accent-rose-soft)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {buildFeedback.correct ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-rose)' }} />
                          )}
                          <span>{buildFeedback.message}</span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </>
              )}
            </section>
          )}

          {/* Fórmula Maestra y Tips de Élite */}
          <section className="liquid-glass rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" style={{ color: activePillar.color }} />
              <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Fórmula Maestra y Tips de Élite
              </h3>
            </div>

            <div className="liquid-glass-inset rounded-[20px] px-5 py-4">
              <span className="text-[11px] font-medium block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Estructura esencial
              </span>
              <code
                className="font-mono-num text-sm sm:text-base font-semibold block leading-relaxed break-words"
                style={{ color: activePillar.color }}
              >
                {tipsAndFormula.formulaCard}
              </code>
            </div>

            {tipsAndFormula.proTips.length > 0 && (
              <ul className="grid sm:grid-cols-2 gap-2.5">
                {tipsAndFormula.proTips.map((tip: string, idx: number) => (
                  <li
                    key={idx}
                    className="liquid-glass-inset rounded-[18px] p-3.5 flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span
                      className="font-mono-num text-[10px] font-semibold w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${activePillar.color} 14%, transparent)`,
                        color: activePillar.color,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* When to use & Trigger */}
          <section className="grid md:grid-cols-2 gap-4">
            <div className="liquid-glass rounded-[24px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-emerald)' }} />
                <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Cuándo conviene usarlo
                </h3>
              </div>
              <ul className="space-y-2">
                {activeMethod.whenToUse.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                      style={{ backgroundColor: 'var(--accent-emerald)' }}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="liquid-glass rounded-[24px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4" style={{ color: 'var(--accent-amber)' }} />
                <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Disparador mental
                </h3>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {activeMethod.mentalTrigger}
              </p>
              <div className="liquid-glass-inset rounded-[18px] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2" style={{ color: 'var(--text-muted)' }}>
                <span>
                  Utilidad cotidiana:{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {activeMethod.everydayScore}/5
                  </strong>
                </span>
                <span>
                  Dificultad:{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {activeMethod.difficulty}/5
                  </strong>
                </span>
              </div>
            </div>
          </section>

          {/* School Comparison */}
          <SchoolComparisonCard
            comparison={activeMethod.schoolComparison}
            methodName={activeMethod.shortName}
          />
        </div>
      </div>

      {/* Mobile Fullscreen Method Picker Sheet (Portal avoids transform containing block) */}
      {mobilePickerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Seleccionar método del laboratorio"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 94%, transparent)',
            backdropFilter: 'blur(28px) saturate(180%)',
            WebkitBackdropFilter: 'blur(28px) saturate(180%)',
          }}
        >
          <div
            className="safe-top px-4 pb-3 border-b space-y-3 shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Laboratorio Visual
                </p>
                <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Elegir método ({METHODS.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMobilePickerOpen(false)}
                aria-label="Cerrar selector de métodos"
                className="liquid-glass-pill h-10 w-10 min-h-[40px] min-w-[40px] rounded-full inline-flex items-center justify-center cursor-pointer shrink-0"
                style={{ color: 'var(--text-primary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar método..."
                aria-label="Buscar método en el selector"
                className="liquid-glass-inset w-full min-h-[42px] h-[42px] pl-10 pr-4 rounded-full text-base sm:text-sm outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 pb-0.5 -mx-1 px-1">
              <button
                type="button"
                onClick={() => setPillarFilter('all')}
                className="min-h-[38px] px-3.5 rounded-full text-xs font-medium shrink-0 cursor-pointer"
                style={{
                  backgroundColor: pillarFilter === 'all' ? 'var(--accent-cyan)' : 'var(--bg-surface)',
                  color: pillarFilter === 'all' ? '#ffffff' : 'var(--text-secondary)',
                  border: pillarFilter === 'all' ? '1px solid transparent' : '1px solid var(--glass-edge)',
                }}
              >
                Todos ({METHODS.length})
              </button>
              {PILLARS.map((pillar) => {
                const active = pillarFilter === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setPillarFilter(pillar.id)}
                    className="min-h-[38px] px-3.5 rounded-full text-xs font-medium shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? `color-mix(in srgb, ${pillar.color} 16%, var(--bg-surface-strong))`
                        : 'var(--bg-surface)',
                      border: active
                        ? `1px solid color-mix(in srgb, ${pillar.color} 42%, transparent)`
                        : '1px solid var(--glass-edge)',
                      color: active ? pillar.color : 'var(--text-secondary)',
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: pillar.color }} />
                    {pillar.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 safe-bottom space-y-2.5 min-h-0">
            {filteredMethods.length === 0 ? (
              <div
                className="liquid-glass rounded-[22px] p-6 text-sm text-center"
                style={{ color: 'var(--text-muted)' }}
              >
                Sin coincidencias para esa búsqueda.
              </div>
            ) : (
              filteredMethods.map((method) => {
                const pillar = getPillarById(method.pillar) ?? PILLARS[0];
                return (
                  <div key={method.id} className="min-w-0">
                    <MethodCard
                      method={method}
                      pillar={pillar}
                      progress={state.methodProgress[method.id]}
                      isSelected={method.id === activeMethod.id}
                      onOpen={handleSelectMethod}
                      compact
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>,
          document.body
        )}

      {/* Fullscreen Diagram Zoom Modal (Portal avoids transform containing block) */}
      {zoomDiagramOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
          className="fixed inset-0 z-50 flex flex-col p-3 sm:p-6 safe-top safe-bottom"
          role="dialog"
          aria-modal="true"
          aria-label="Diagrama ampliado"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 95%, transparent)',
            backdropFilter: 'blur(30px) saturate(185%)',
            WebkitBackdropFilter: 'blur(30px) saturate(185%)',
          }}
        >
          <div className="w-full max-w-6xl mx-auto flex flex-col gap-3 flex-1 min-h-0 justify-center">
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium truncate" style={{ color: activePillar.color }}>
                  {activeMethod.shortName} · Paso {activeStep + 1}/{trace.steps.length}
                </p>
                <p
                  className="font-mono-num text-base sm:text-xl font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {trace.problemText} = {trace.formattedAnswer}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoomFitWidth((prev) => !prev)}
                  className="sm:hidden liquid-glass-pill min-h-[40px] px-3 rounded-full text-xs font-medium cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {zoomFitWidth ? 'Ampliar' : 'Ajustar'}
                </button>
                <button
                  type="button"
                  onClick={() => setZoomDiagramOpen(false)}
                  aria-label="Cerrar diagrama ampliado"
                  className="liquid-glass-pill h-10 w-10 min-h-[40px] min-w-[40px] rounded-full inline-flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="liquid-glass-strong rounded-[28px] p-4 sm:p-8 max-h-[82vh] overflow-auto min-w-0">
              <div className={zoomFitWidth ? 'w-full min-w-0' : 'w-full min-w-[600px] sm:min-w-0'}>
                <VisualizerRenderer
                  visual={trace.visual}
                  activeStep={activeStep}
                  totalSteps={trace.steps.length}
                  problemText={trace.problemText}
                />
              </div>
            </div>

            {!zoomFitWidth && (
              <p className="sm:hidden text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Desliza lateralmente para explorar el diagrama ampliado
              </p>
            )}
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
