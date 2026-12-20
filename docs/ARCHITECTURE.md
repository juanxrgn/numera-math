# Arquitectura de Numera v3 Definitivo

Numera v3 Definitivo es una aplicación SPA modular, determinista y sin backend construida con **React + TypeScript + Vite**. Se ejecuta íntegramente en el navegador con persistencia local en `localStorage`, un **motor matemático puro** de **10 pilares y 35 métodos**, **34 visualizadores SVG tipados**, **4 juegos interactivos**, **construcción guiada paso a paso**, **diagnóstico inteligente de errores**, **rating Elo adaptativo** y el sistema óptico **Liquid Glass**.

---

## 1. Estructura de directorios

```text
src/
├── types/
│   └── math.ts                  # Contratos centrales: 10 pilares, 35 métodos, 34 VisualPayload, juegos y Elo
├── engine/                      # Motor matemático puro (sin React ni DOM)
│   ├── pillars.ts               # Metadatos de los 10 pilares (PILLARS, getPillarById)
│   ├── addition.ts              # 3 métodos de suma
│   ├── subtraction.ts           # 3 métodos de resta
│   ├── multiplication.ts        # 7 métodos de multiplicación
│   ├── division.ts              # 3 métodos de división y aritmética modular
│   ├── percentages.ts           # Fracciones mariposa, porcentajes reversibles y cambio compuesto
│   ├── advanced.ts              # Potencias y raíces (cuadrados, raíz cuadrada y raíz cúbica)
│   ├── algebra.ts               # Balanza de ecuaciones, escalera de Gauss y ecuación cuadrática
│   ├── applied.ts               # Calendario Doomsday y escala Fermi / logaritmos
│   ├── probability.ts           # Bayes, combinatoria/Pascal, valor esperado y distribución normal
│   ├── calculus.ts              # Derivada, integral de Riemann, vectores, matrices 2×2 y trigonometría
│   ├── proceduralGenerator.ts   # Generador procedural infinito (Dojo e inputs aleatorios)
│   ├── strategyDetector.ts      # Recomendador heurístico de estrategia y reto diario
│   ├── everyday.ts              # 6 calculadoras puras + generateEverydayChallenges(count?)
│   ├── errorDiagnosis.ts        # Diagnóstico inteligente de errores (diagnoseError) y tips/fórmulas
│   ├── gamesEngine.ts           # Generadores puros para los 4 juegos interactivos
│   └── index.ts                 # Barrel export unificado
├── visualizers/                 # 34 visualizadores geométricos SVG declarativos
│   ├── VisualizerRenderer.tsx   # Despachador exhaustivo por visual.kind
│   └── ...Viz.tsx               # Componentes SVG puros con viewBox fluido
├── store/
│   └── useProgressStore.tsx     # Contexto global, XP, Elo, récords de juegos, logros, tema e import/export JSON
├── components/                  # UI óptica reutilizable
│   ├── AchievementToast.tsx     # Cápsula .liquid-glass-strong (incluye Gamepad2, BarChart2, TrendingUp)
│   ├── QuickCheatSheetModal.tsx # Chuleta mental imprimible (10 pilares / 35 métodos + fórmula y tip)
│   └── ...                      # Layout, MasteryRing, MethodCard, SchoolComparisonCard, StepPlayer
├── pages/                       # Vistas principales
│   ├── DashboardPage.tsx        # Inicio, acceso a pilares, progreso rápido y reto diario
│   ├── LabPage.tsx              # Laboratorio visual paso a paso, construcción guiada y comparativa escolar
│   ├── DojoPage.tsx             # Práctica guiada, estrategia, sprint, infinito y adaptativo
│   ├── GamesPage.tsx            # 4 juegos: Flash Mental, Radar, Match de Estrategias y Duelo < = >
│   ├── EverydayPage.tsx         # 6 simuladores + retos procedurales infinitos por lotes
│   └── ProgressPage.tsx         # Analítica, Elo adaptativo, récords de juegos, mapa 10×35 y respaldo JSON
├── App.tsx                      # Navegación superior, modales globales y enrutamiento por estado
├── main.tsx                     # Arranque de React
└── index.css                    # Sistema óptico Liquid Glass (Pearl Daylight + Obsidian Smoked)
```

---

## 2. Flujo de datos unidireccional

```mermaid
flowchart LR
    U["Interacción del usuario"] --> P["Páginas (Lab / Dojo / Games / Everyday / Progress)"]
    P --> E["src/engine (funciones puras)"]
    E --> T["MethodTrace { steps, visual } + Juegos + Diagnóstico"]
    T --> V["src/visualizers (34 SVG fluidos)"]
    P --> S["useProgressStore"]
    S --> LS["localStorage"]
    S --> UI["Toast de logros, Nivel, Elo, Récords y Mapa de calor"]
```

1. **Entradas controladas**: el usuario manipula operandos en el Laboratorio, configura una tanda en el Dojo, juega en cualquiera de los 4 minijuegos o resuelve un reto cotidiano.
2. **Motor determinista**: `src/engine` devuelve `MethodTrace`, rondas de juego (`EstimationRound`, `MatchPairItem[]`, `CompareDuelRound`), diagnósticos de error (`ErrorDiagnosis`), fórmulas maestras y tips (`getMethodTipsAndFormula`).
3. **Renderizado SVG declarativo**: `VisualizerRenderer` despacha el visualizador exacto mediante un `switch` exhaustivo sobre `visual.kind`.
4. **Persistencia, Elo y logros**: `useProgressStore` actualiza XP, `eloRating`, `gameHighScores`, rachas, sesiones (`guided`, `strategy`, `sprint`, `everyday`, `daily`, `infinite`, `game`, `adaptive`), repaso espaciado y logros encolados en `AchievementToast`.

---

## 3. Los 10 pilares y 34 contratos `VisualPayload`

En `src/types/math.ts`, `VisualPayload` es una **unión discriminada** por el campo `kind`. TypeScript garantiza de forma exhaustiva en compilación que cada método entrega los datos exactos requeridos por su visualizador SVG.

| Pilar | `kind` | Método(s) | Descripción geométrica |
| --- | --- | --- | --- |
| `addition` | `place-value-merge` | `add-left-to-right` | Fusión por valor posicional |
| `addition` | `compensation-magnet` | `add-compensation` | Redondeo con transferencia o sobrepaso |
| `addition` | `chain-pairs` | `add-chain-grouping` | Emparejamiento de sumandos amigables |
| `subtraction` | `number-line-jump` | `sub-shopkeeper`, `sub-constant-diff` | Saltos o desplazamiento constante (`variant`) |
| `subtraction` | `vedic-complement` | `sub-vedic-9-10` | Regla védica *todas de 9, la última de 10* |
| `multiplication` | `area-model` | `mul-area-model` | Matriz rectangular de productos parciales |
| `multiplication` | `japanese-lines` | `mul-japanese-lines` | Haces diagonales e intersecciones |
| `multiplication` | `halving-doubling` | `mul-halving-doubling` | Conservación de área al dividir/duplicar |
| `multiplication` | `crosswise-vedic` | `mul-vedic-crosswise` | Conexiones verticales y cruzadas |
| `multiplication` | `diff-squares` | `mul-diff-squares` | Cuadrado recortado $(m+d)(m-d)=m^2-d^2$ |
| `multiplication` | `near-base-cross` | `mul-near-base` | Déficits/excesos en cruz respecto a base $10^n$ |
| `multiplication` | `trachtenberg-neighbor` | `mul-trachtenberg` | Regla dígito + vecino (×5, ×9, ×11, ×12) |
| `division` | `chunking-division` | `div-chunking` | Partición del dividendo en bloques |
| `division` | `ratio-scale` | `div-scaling` | Escalado equivalente de dividendo y divisor |
| `division` | `mod-wheel` | `div-casting-nines` | Rueda modular (mod 9) y criterios de divisibilidad |
| `division` | `fraction-butterfly` | `frac-visual-butterfly` | Alas cruzadas y reducción por MCD |
| `percentages` | `percentage-grid` | `pct-flip-chunks` | Rejilla 100%, inversión y bloques clave |
| `percentages` | `compound-bar` | `pct-compound-change` | Variaciones encadenadas y recuperación inversa |
| `powers` | `square-root-geo` | `adv-squares-roots` | Expansión $(b \pm d)^2$ y aproximación de $\sqrt{n}$ |
| `powers` | `cube-root-geo` | `adv-cube-root` | Mapeo del último dígito y refinamiento Newton |
| `algebra` | `equation-balance` | `alg-balance-equations` | Balanza paso a paso para $ax+b=cx+d$ |
| `algebra` | `gauss-staircase` | `alg-gauss-series` | Escalera emparejada para series aritméticas |
| `applied` | `doomsday-wheel` | `adv-doomsday-calendar` | Rueda ancla de siglo, año y día de la semana |
| `applied` | `fermi-scale` | `adv-fermi-log` | Escala logarítmica para $2^n$ y $\log_{10}$ |
| `probability` | `bayes-grid` | `prob-bayes-visual` | Matriz de frecuencias naturales (VP, FP, FN, VN) |
| `probability` | `combinatorics-pascal` | `prob-combinatorics` | Triángulo de Pascal para $C(n,k)$ y permutaciones |
| `probability` | `expected-value` | `prob-expected-value` | Distribución de resultados, esperanza y desviación |
| `probability` | `normal-curve` | `stat-distributions` | Campana gaussiana, puntaje $z$ y bandas 68–95% |
| `calculus` | `derivative-slope` | `calc-derivative-slope` | Curva cuadrática y recta tangente en $x_0$ |
| `calculus` | `integral-riemann` | `calc-integral-area` | Rectángulos de Riemann vs integral definida exacta |
| `calculus` | `pythagoras-vector` | `geo-pythagoras-vectors` | Vectores en $\mathbb{R}^2$, norma, producto punto y ángulo |
| `calculus` | `quadratic-square` | `alg-quadratic-visual` | Completación visual del cuadrado y raíces |
| `calculus` | `matrix-transform` | `calc-matrices-2d` | Transformación lineal de $(\hat{i}, \hat{j})$ y determinante |
| `calculus` | `unit-circle-trig` | `applied-trigonometry` | Círculo unitario, seno, coseno y tangente |

---

## 4. Subsistemas v3 Definitivo

### 4.1. Juegos Interactivos (`GamesPage.tsx`)
- **`generateFlashMentalRound(elo, voiceFriendly?)`**: genera retos de lectura rápida y memoria de trabajo escalados al Elo del usuario; soporta locución `speechSynthesis` (`es-ES`), relectura con penalización del 50%, diagnóstico con `diagnoseError` y `<VisualizerRenderer />` opcional.
- **`generateEstimationRound(difficulty)`**: entrega expresión, valor exacto, rango de slider, paso y `mentalTrick`. Puntúa por error porcentual relativo (`<2%` = 100 pts, `<5%` = 75 pts, `<10%` = 50 pts, `<20%` = 25 pts).
- **`generateStrategyMatchBoard(pairsCount?)`**: devuelve parejas `MatchPairItem` (operación ↔ atajo/equivalencia) barajadas independientemente para conexión mental rápida.
- **`generateCompareDuelRound(difficulty)`**: genera `CompareDuelRound` con dos expresiones equivalentes o cercanas, respuesta `< | = | >` y `shortcutExplanation`, controlable con ratón o teclado (`ArrowLeft`, `ArrowDown` / `=`, `ArrowRight`).

### 4.2. Construcción guiada y diagnóstico inteligente
- **`StepCheckpoint`**: contrato para validar pasos intermedios en el aprendizaje activo antes de mostrar la solución final.
- **`diagnoseError(...)`**: produce un `ErrorDiagnosis` (`code`, `headline`, `explanation`, `tip`) contextualizado al método cuando el estudiante falla.
- **`getMethodTipsAndFormula(methodId)`**: centraliza la **Fórmula Maestra** y los consejos prácticos consumidos por `LabPage` y `QuickCheatSheetModal`.

### 4.3. Generador procedural infinito y Vida Real
- **Dojo**: soporta modos `guided`, `strategy`, `sprint`, `infinite`, `daily` y `adaptive`.
- **Vida Real**: `generateEverydayChallenges(count?)` genera lotes infinitos combinando las 6 categorías (`discounts`, `tips`, `vat`, `finance`, `travel`, `kitchen`).

---

## 5. Estado global, Elo y persistencia (`useProgressStore`)

- **Derivados**: `globalMastery` (media sobre los 35 métodos), `levelInfo`, `pendingAchievement`, `getWeakMethods(limit)`.
- **Estado v3**: `eloRating` (inicial `1000`, rango `400–2600`; categorías: Iniciado `<1100`, Ágil `1100–1299`, Avanzado `1300–1499`, Estratega `1500–1799`, Maestro `≥1800`) y `gameHighScores` (`Record<GameId, GameScoreEntry>`).
- **Acciones**: `markLabVisited`, `recordAnswer`, `recordSession`, `recordGameResult`, `completeDailyChallenge`, `completeEverydayChallenge`.
- **Preferencias y respaldo**: `toggleTheme` (`light` Pearl Daylight / `dark` Obsidian Smoked), `dismissAchievement`, `exportProgressJson`, `importProgressJson` y `resetProgress` (con doble confirmación).

---

## 6. Sistema óptico Liquid Glass (`src/index.css`)

Diseñado bajo la estética **Apple visionOS / macOS Tahoe** con paleta mineral contenida (cero bordes neón):

- **Pearl Daylight (`[data-theme="light"]`, por defecto)** y **Obsidian Smoked (`[data-theme="dark"]`)**.
- **Cuatro superficies ópticas**: `.liquid-glass`, `.liquid-glass-strong`, `.liquid-glass-pill` y `.liquid-glass-inset`.
- **Tipografía**: `Plus Jakarta Sans` (`.font-display`), `Inter` (cuerpo) y `JetBrains Mono` con `tabular-nums` (`.font-mono-num`) exclusivamente para cifras.
- **Accesibilidad e impresión**: respeta `@media (prefers-reduced-motion: reduce)` y `@media print` ocultando `.no-print` para imprimir `QuickCheatSheetModal` sobre fondo blanco limpio.

---

## 7. Guía para añadir un nuevo método

1. **Actualizar contratos en `src/types/math.ts`**: añadir el nuevo `MethodId` y, si requiere gráfico propio, su `VisualizerKind` e interfaz dentro de `VisualPayload`.
2. **Implementar en `src/engine/`**: definir `MathMethodDefinition` con `solve(inputs)`, `generateProblem(difficulty)`, `formulaCard` y `proTips`, y registrarlo en `METHODS` (`src/engine/index.ts`).
3. **Crear o reutilizar visualizador en `src/visualizers/`**: implementar un SVG puro con `viewBox` fluido y conectarlo en `VisualizerRenderer.tsx`.
4. **Verificar y compilar**: ejecutar `npm run typecheck`, `npm run test` y `npm run build`.
   - `LabPage`, `DojoPage`, `ProgressPage` (mapa de calor dinámico) y `QuickCheatSheetModal` consumen `PILLARS` y `METHODS` dinámicamente, integrando el nuevo método automáticamente.
