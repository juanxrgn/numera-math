import type { PillarId, PillarInfo } from '../types/math';

export const PILLARS: PillarInfo[] = [
  {
    id: 'addition',
    title: 'Sumas',
    subtitle: 'Izquierda a derecha, imán decimal y parejas',
    color: '#0071e3',
    icon: 'Plus',
    description:
      'Calcula sumas al instante descomponiendo por valor posicional, atrayendo hacia decenas y centenas amigables o agrupando cadenas en pares de 10 y 100.',
  },
  {
    id: 'subtraction',
    title: 'Restas',
    subtitle: 'Saltos, complementos y desplazamiento',
    color: '#b45309',
    icon: 'Minus',
    description:
      'Olvida las llevadas confusas: salta hacia adelante como un cajero, usa el truco védico 9 y 10 o desplaza ambos números a la vez.',
  },
  {
    id: 'multiplication',
    title: 'Multiplicación',
    subtitle: 'Áreas, Nikhilam, Trachtenberg y simetría',
    color: '#0f766e',
    icon: 'X',
    description:
      'Convierte productos complejos en figuras visuales, dobla y divide a la mitad, aplica Nikhilam cerca de 100/1000, el sistema Trachtenberg o diferencias de cuadrados.',
  },
  {
    id: 'division',
    title: 'División y Fracciones',
    subtitle: 'Fragmentación, escala, mod 9 y mariposa',
    color: '#4f46e5',
    icon: 'Divide',
    description:
      'Divide restando grandes bloques, escala ÷5/÷25/÷125, comprueba resultados con la prueba del 9 y suma fracciones al instante con el método mariposa.',
  },
  {
    id: 'percentages',
    title: 'Porcentajes',
    subtitle: 'Reversibilidad, bloques y variación compuesta',
    color: '#be123c',
    icon: 'Percent',
    description:
      'Domina x% de y = y% de x, arma cualquier porcentaje con piezas clave y entiende los cambios encadenados y la recuperación inversa.',
  },
  {
    id: 'powers',
    title: 'Potencias y Raíces',
    subtitle: 'Cuadrados mentales, raíces cuadradas y cúbicas',
    color: '#0369a1',
    icon: 'Radical',
    description:
      'Domina cuadrados cerca de múltiplos de 10, terminados en 5, aproxima raíces cuadradas geométricamente y halla raíces cúbicas en segundos.',
  },
  {
    id: 'algebra',
    title: 'Álgebra y Series',
    subtitle: 'Balanza de ecuaciones y sumas de Gauss',
    color: '#6d28d9',
    icon: 'Sigma',
    description:
      'Visualiza ecuaciones lineales como una balanza física equilibrada y suma progresiones enteras al instante emparejando extremos como Gauss.',
  },
  {
    id: 'applied',
    title: 'Cálculo Aplicado',
    subtitle: 'Calendario Doomsday y estimación de Fermi',
    color: '#047857',
    icon: 'Calendar',
    description:
      'Adivina el día de la semana de cualquier fecha con el algoritmo de Conway y estima órdenes de magnitud con potencias de 2 y logaritmos mentales.',
  },
  {
    id: 'probability',
    title: 'Probabilidad y Estadística',
    subtitle: 'Bayes, azar, Pascal y distribuciones',
    color: '#7c3aed',
    icon: 'BarChart2',
    description:
      'Piensa con frecuencias naturales en Bayes, domina combinatoria con el triángulo de Pascal, halla valores esperados y lee la campana de Gauss.',
  },
  {
    id: 'calculus',
    title: 'Cálculo y Geometría',
    subtitle: 'Derivadas, integrales, vectores, matrices y trig.',
    color: '#0284c7',
    icon: 'TrendingUp',
    description:
      'Visualiza pendientes tangentes, áreas de Riemann, producto escalar, completar el cuadrado, determinantes 2×2 y el círculo unitario.',
  },
];

export function getPillarById(id: PillarId): PillarInfo {
  const found = PILLARS.find((pillar) => pillar.id === id);
  if (!found) {
    throw new Error(`Pilar matemático no encontrado: ${id}`);
  }
  return found;
}
