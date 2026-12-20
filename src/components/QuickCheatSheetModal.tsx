import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Compass, Printer, X } from 'lucide-react';
import { METHODS, PILLARS, getMethodTipsAndFormula } from '../engine';
import type { MathMethodDefinition, MethodId, PillarId } from '../types/math';

interface QuickCheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMethod: (methodId: MethodId) => void;
}

function getOneLineExample(method: MathMethodDefinition): string {
  const sample = method.presets[0];
  if (!sample) {
    return method.tagline;
  }

  try {
    const trace = method.solve(sample.inputs);
    return `${trace.problemText} = ${trace.formattedAnswer}`;
  } catch {
    return sample.label;
  }
}

export function QuickCheatSheetModal({
  isOpen,
  onClose,
  onSelectMethod,
}: QuickCheatSheetModalProps) {
  const [selectedPillar, setSelectedPillar] = useState<'all' | PillarId>('all');

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const grouped = useMemo(() => {
    return PILLARS.map((pillar) => ({
      pillar,
      methods: METHODS.filter((method) => method.pillar === pillar.id),
    })).filter((group) => group.methods.length > 0);
  }, []);

  if (!isOpen) {
    return null;
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 print:static print:block print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheatsheet-title"
    >
      <div
        className="no-print fixed inset-0 backdrop-blur-md transition-opacity"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.38)' }}
        onClick={onClose}
      />

      <div className="liquid-glass-strong relative z-10 flex h-[100dvh] max-h-[100dvh] w-full max-w-6xl flex-col overflow-hidden rounded-none sm:h-auto sm:max-h-[92vh] sm:rounded-[32px] print:h-auto print:max-h-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        <header
          className="safe-top flex flex-wrap items-center justify-between gap-3 border-b px-4 pb-3.5 sm:gap-4 sm:px-7 sm:py-4 print:border-slate-300"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div
              className="liquid-glass-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-11 sm:w-11"
              style={{ color: 'var(--accent-cyan)' }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p
                className="truncate text-[11px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--accent-cyan)' }}
              >
                Referencia rápida · {PILLARS.length} pilares · {METHODS.length} métodos
              </p>
              <h2
                id="cheatsheet-title"
                className="font-display truncate text-lg font-bold sm:text-2xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Chuleta Mental de Numera
              </h2>
            </div>
          </div>

          <div className="no-print flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="liquid-glass-pill inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm"
              style={{ color: 'var(--text-primary)' }}
            >
              <Printer className="h-4 w-4" style={{ color: 'var(--accent-cyan)' }} />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar chuleta rápida"
              className="liquid-glass-pill inline-flex h-[42px] w-[42px] min-h-[42px] min-w-[42px] items-center justify-center rounded-full"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        <div className="safe-bottom flex-1 overflow-y-auto px-4 pt-4 sm:px-7 sm:py-6 print:overflow-visible">
          <div
            className="liquid-glass-inset mb-5 flex items-start gap-3 rounded-2xl px-4 py-3 text-sm leading-relaxed print:border-slate-300"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Compass
              className="mt-0.5 h-4.5 w-4.5 shrink-0"
              style={{ color: 'var(--accent-amber)' }}
            />
            <span>
              Regla de oro:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                transforma primero la operación
              </strong>{' '}
              para liberar tu memoria de trabajo y calcula de izquierda a derecha siempre que sea
              posible.
            </span>
          </div>

          {/* Filtro rápido por pilar (solo en pantalla; al imprimir se muestran todos) */}
          <nav
            aria-label="Filtrar chuleta por pilar"
            className="no-print no-scrollbar mb-5 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:mb-7 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            <button
              type="button"
              onClick={() => setSelectedPillar('all')}
              className="liquid-glass-pill inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={{
                color: selectedPillar === 'all' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                borderColor:
                  selectedPillar === 'all'
                    ? 'color-mix(in srgb, var(--accent-cyan) 42%, var(--glass-edge))'
                    : 'var(--glass-edge)',
                background:
                  selectedPillar === 'all' ? 'var(--accent-cyan-soft)' : undefined,
              }}
            >
              Todos ({METHODS.length})
            </button>
            {grouped.map(({ pillar, methods }) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setSelectedPillar(pillar.id)}
                  className="liquid-glass-pill inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  style={{
                    color: active ? pillar.color : 'var(--text-secondary)',
                    borderColor: active
                      ? `color-mix(in srgb, ${pillar.color} 44%, var(--glass-edge))`
                      : 'var(--glass-edge)',
                    background: active
                      ? `color-mix(in srgb, ${pillar.color} 12%, transparent)`
                      : undefined,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: pillar.color }}
                  />
                  <span>{pillar.title}</span>
                  <span className="font-mono-num opacity-70">{methods.length}</span>
                </button>
              );
            })}
          </nav>

          <div className="space-y-8">
            {grouped.map(({ pillar, methods }) => {
              const isHiddenOnScreen = selectedPillar !== 'all' && selectedPillar !== pillar.id;
              return (
                <section
                  key={pillar.id}
                  className={`break-inside-avoid ${isHiddenOnScreen ? 'hidden print:block' : ''}`}
                >
                  <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: pillar.color }}
                    />
                    <h3
                      className="font-display text-lg font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {pillar.title}
                    </h3>
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {pillar.subtitle}
                    </span>
                    <span
                      className="font-mono-num rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${pillar.color} 12%, transparent)`,
                        color: pillar.color,
                      }}
                    >
                      {methods.length}
                    </span>
                    <div
                      className="ml-1 hidden h-px flex-1 sm:block"
                      style={{ backgroundColor: 'var(--border-subtle)' }}
                    />
                  </div>

                  <div className="grid gap-3.5 md:grid-cols-2">
                    {methods.map((method) => {
                      const exampleText = getOneLineExample(method);
                      const tipsMeta = getMethodTipsAndFormula(method.id);
                      const formula = tipsMeta?.formulaCard || method.formulaCard;
                      const firstTip = tipsMeta?.proTips?.[0] || method.proTips?.[0];
                      return (
                        <article
                          key={method.id}
                          className="liquid-glass flex min-w-0 flex-col justify-between rounded-3xl p-4 sm:p-4.5 break-inside-avoid print:border-slate-300 print:bg-white"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4
                                  className="font-display text-[15px] leading-snug font-semibold"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {method.name}
                                </h4>
                                <p
                                  className="mt-0.5 text-xs leading-relaxed"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {method.tagline}
                                </p>
                              </div>
                              <span
                                className="font-mono-num shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                                style={{
                                  backgroundColor: `color-mix(in srgb, ${pillar.color} 12%, transparent)`,
                                  border: `1px solid color-mix(in srgb, ${pillar.color} 26%, transparent)`,
                                  color: pillar.color,
                                }}
                              >
                                Nv.{method.difficulty}
                              </span>
                            </div>

                            {formula && (
                              <div
                                className="mt-3 rounded-2xl px-3.5 py-2.5 print:border print:border-slate-300"
                                style={{
                                  backgroundColor: `color-mix(in srgb, ${pillar.color} 9%, var(--bg-inset))`,
                                  border: `1px solid color-mix(in srgb, ${pillar.color} 26%, var(--glass-edge))`,
                                }}
                              >
                                <span
                                  className="block text-[10px] font-semibold tracking-[0.12em] uppercase"
                                  style={{ color: pillar.color }}
                                >
                                  Fórmula Maestra
                                </span>
                                <code
                                  className="font-mono-num mt-0.5 block text-xs leading-snug font-semibold break-words"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {formula}
                                </code>
                              </div>
                            )}

                            <div
                              className="liquid-glass-inset mt-2.5 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <span
                                className="mr-1.5 text-[10px] font-semibold tracking-wider uppercase"
                                style={{ color: pillar.color }}
                              >
                                Disparador:
                              </span>
                              {method.mentalTrigger}
                            </div>

                            {firstTip && (
                              <p
                                className="mt-2.5 text-xs leading-relaxed"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <span
                                  className="mr-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase"
                                  style={{ color: 'var(--accent-amber)' }}
                                >
                                  Tip clave:
                                </span>
                                {firstTip}
                              </p>
                            )}

                            {method.whenToUse.length > 0 && (
                              <div className="mt-2.5">
                                <p
                                  className="text-[10px] font-semibold tracking-[0.12em] uppercase"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  Cuándo usarlo
                                </p>
                                <ul
                                  className="mt-1 space-y-1 text-xs leading-relaxed"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {method.whenToUse.slice(0, 2).map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <span
                                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                                        style={{ backgroundColor: pillar.color }}
                                      />
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          <div
                            className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          >
                            <div className="min-w-0 flex-1">
                              <span
                                className="block text-[10px] font-semibold tracking-[0.12em] uppercase"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Ejemplo
                              </span>
                              <code
                                className="font-mono-num block text-xs leading-snug font-semibold break-words"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {exampleText}
                              </code>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                onSelectMethod(method.id);
                                onClose();
                              }}
                              className="no-print liquid-glass-pill inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                              style={{
                                color: pillar.color,
                                borderColor: `color-mix(in srgb, ${pillar.color} 32%, var(--glass-edge))`,
                              }}
                            >
                              <span>Abrir</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
