import React from 'react';
import { CheckCircle2, Clock, Layers } from 'lucide-react';
import type { SchoolComparison } from '../types/math';

interface SchoolComparisonCardProps {
  comparison: SchoolComparison;
  methodName: string;
}

export const SchoolComparisonCard: React.FC<SchoolComparisonCardProps> = ({ comparison, methodName }) => {
  return (
    <section
      className="liquid-glass rounded-[24px] overflow-hidden"
      aria-label="Comparativa frente al método tradicional escolar"
    >
      <div
        className="px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Comparativa cognitiva
          </p>
          <h3 className="font-display text-lg font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            Algoritmo escolar vs. {methodName}
          </h3>
        </div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium font-mono-num"
          style={{
            backgroundColor: 'var(--accent-emerald-soft)',
            color: 'var(--accent-emerald)',
          }}
        >
          <Clock className="w-3.5 h-3.5" />
          {comparison.mentalStepsSaved}
        </span>
      </div>

      <div
        className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {/* Tradicional */}
        <div className="p-6 flex flex-col gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-medium"
              style={{ color: 'var(--accent-rose)' }}
            >
              <Layers className="w-3.5 h-3.5" />
              Método tradicional
            </span>
            <h4 className="font-display text-base font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
              {comparison.schoolTitle}
            </h4>
          </div>

          <ol className="space-y-2.5 flex-1">
            {comparison.schoolSteps.map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span
                  className="font-mono-num text-[11px] font-semibold w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'var(--accent-rose-soft)',
                    color: 'var(--accent-rose)',
                  }}
                >
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div
            className="liquid-glass-inset rounded-[18px] p-3.5 text-xs leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="font-semibold" style={{ color: 'var(--accent-rose)' }}>
              Carga mental:{' '}
            </span>
            {comparison.schoolCognitiveLoad}
          </div>
        </div>

        {/* Numera */}
        <div className="p-6 flex flex-col gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-medium"
              style={{ color: 'var(--accent-emerald)' }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Enfoque Numera
            </span>
            <h4 className="font-display text-base font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
              Lectura visual directa
            </h4>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <div className="liquid-glass-inset rounded-[18px] p-4">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                {comparison.numeraAdvantage}
              </p>
            </div>
          </div>

          <div
            className="rounded-[18px] px-4 py-3 flex items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--accent-cyan-soft)' }}
          >
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Ahorro estimado
            </span>
            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--accent-cyan)' }}>
              {comparison.mentalStepsSaved}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
