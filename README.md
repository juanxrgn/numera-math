# Numera — Matemáticas Visuales

**[Probar en vivo → juanxrgn.github.io/numera-math](https://juanxrgn.github.io/numera-math/)** · Gratis, sin registro, 100% local y offline en iPhone.

**Laboratorio visual interactivo de cálculo mental, probabilidad, estadística, cálculo diferencial e integral, álgebra lineal, geometría y juegos cognitivos.**

Numera v3 Definitivo convierte el pensamiento matemático en una experiencia visual, táctil y adaptativa. En lugar de obligarte a memorizar algoritmos rígidos diseñados para el papel, te enseña **cómo piensan los números** mediante **34 visualizadores SVG interactivos**, comparación directa frente al método escolar, construcción guiada paso a paso, diagnóstico inteligente de errores, **4 juegos interactivos de estudio**, generador procedural infinito y un sistema de **rating Elo adaptativo**.

---

## ¿Por qué NO métodos escolares tradicionales?

La aritmética escolar clásica (sumas con "llevadas" de derecha a izquierda, restas "pidiendo prestado", división larga en galera) se optimizó hace siglos para **minimizar el espacio en un cuaderno**, no para **minimizar la carga en la memoria de trabajo humana**.

Numera prioriza estrategias diseñadas para pensar con claridad:

- **De izquierda a derecha**: primero comprendes la magnitud aproximada del resultado y luego afinas el detalle.
- **Transformación antes que cálculo**: redondear, escalar, emparejar o invertir porcentajes convierte operaciones incómodas en cuentas inmediatas.
- **Geometría e intuición visual**: áreas proporcionales, balanzas algebraicas, escaleras de Gauss, rejillas bayesianas, triángulo de Pascal, campana normal, rectas tangentes, sumas de Riemann, vectores, matrices 2×2 y círculo unitario fijan cada concepto sin memorización ciega.
- **Retroalimentación explicativa**: cuando fallas, el diagnóstico de errores (`diagnoseError`) detecta si fue un error de acarreo, signo, magnitud o atajo para ofrecer una corrección accionable.
- **Comparación transparente**: cada método del Laboratorio muestra explícitamente qué hace el método escolar y cuántos pasos mentales ahorras.

---

## Los 10 pilares y 35 metodologías

| Pilar | Método | ID | Visualización (`kind`) | Idea central |
| --- | --- | --- | --- | --- |
| **Suma** | Izquierda a derecha | `add-left-to-right` | `place-value-merge` | Agrupa primero centenas, luego decenas y al final unidades |
| **Suma** | Compensación | `add-compensation` | `compensation-magnet` | Redondea al múltiplo cómodo y compensa la diferencia |
| **Suma** | Agrupación en cadena | `add-chain-grouping` | `chain-pairs` | Empareja sumandos que forman decenas o centenas exactas |
| **Resta** | El método del tendero | `sub-shopkeeper` | `number-line-jump` | Sube dando saltos desde el sustraendo hasta el minuendo |
| **Resta** | Complemento védico (9 y 10) | `sub-vedic-9-10` | `vedic-complement` | Al restar de $10^n$: cada cifra de 9 y la última no nula de 10 |
| **Resta** | Diferencia constante | `sub-constant-diff` | `number-line-jump` | Desplaza ambos números por igual para limpiar el sustraendo |
| **Multiplicación** | Modelo de área | `mul-area-model` | `area-model` | Parte ambos factores y suma rectángulos parciales |
| **Multiplicación** | Líneas japonesas | `mul-japanese-lines` | `japanese-lines` | Dibuja haces por dígito y cuenta intersecciones por diagonal |
| **Multiplicación** | Mitad y doble | `mul-halving-doubling` | `halving-doubling` | Divide un factor entre 2 y duplica el otro conservando el área |
| **Multiplicación** | Cruzado védico | `mul-vedic-crosswise` | `crosswise-vedic` | Productos verticales y cruzados (*Urdhva Tiryagbhyam*) |
| **Multiplicación** | Diferencia de cuadrados | `mul-diff-squares` | `diff-squares` | Usa el punto medio: $(m+d)(m-d) = m^2 - d^2$ |
| **Multiplicación** | Cerca de base | `mul-near-base` | `near-base-cross` | Calcula déficits/excesos respecto a 10, 100 o 1000 en cruz |
| **Multiplicación** | Trachtenberg (vecinos) | `mul-trachtenberg` | `trachtenberg-neighbor` | Reglas de dígito y vecino para multiplicar rápido por 5, 9, 11 y 12 |
| **División** | Por bloques (*chunking*) | `div-chunking` | `chunking-division` | Extrae múltiplos fáciles del divisor hasta vaciar el dividendo |
| **División** | Escalado proporcional | `div-scaling` | `ratio-scale` | Multiplica o divide ambos términos igual ($\div 5 \rightarrow \times 2 \div 10$) |
| **División** | Prueba del 9 y divisibilidad | `div-casting-nines` | `mod-wheel` | Verifica operaciones y divisibilidad con aritmética modular (mod 9) |
| **División y Fracciones** | Mariposa visual de fracciones | `frac-visual-butterfly` | `fraction-butterfly` | Suma fracciones multiplicando en cruz y simplificando por MCD |
| **Porcentajes** | Inversión y bloques | `pct-flip-chunks` | `percentage-grid` | Aprovecha $x\%\text{ de }y = y\%\text{ de }x$ y arma con 10%, 5% y 1% |
| **Porcentajes** | Cambio compuesto | `pct-compound-change` | `compound-bar` | Calcula variaciones sucesivas reales y el porcentaje de recuperación |
| **Potencias y Raíces** | Cuadrados y raíces | `adv-squares-roots` | `square-root-geo` | Expande $(b \pm d)^2$ y aproxima $\sqrt{n}$ geométricamente |
| **Potencias y Raíces** | Raíz cúbica mental | `adv-cube-root` | `cube-root-geo` | Deduce cubos exactos por último dígito y refina con Newton |
| **Álgebra y Series** | Balanza de ecuaciones | `alg-balance-equations` | `equation-balance` | Despeja $ax+b=cx+d$ manteniendo el equilibrio en ambos platillos |
| **Álgebra y Series** | Escalera de Gauss | `alg-gauss-series` | `gauss-staircase` | Suma progresiones aritméticas emparejando primero + último |
| **Cálculo Aplicado** | Calendario Doomsday | `adv-doomsday-calendar` | `doomsday-wheel` | Determina mentalmente el día de la semana de cualquier fecha |
| **Cálculo Aplicado** | Fermi y logaritmos | `adv-fermi-log` | `fermi-scale` | Estima potencias de 2 y $\log_{10}$ en escala logarítmica |
| **Probabilidad y Estadística** | Teorema de Bayes visual | `prob-bayes-visual` | `bayes-grid` | Frecuencias naturales en población (VP, FP, FN, VN) |
| **Probabilidad y Estadística** | Combinatoria y Pascal | `prob-combinatorics` | `combinatorics-pascal` | Combinaciones y permutaciones sobre el triángulo de Pascal |
| **Probabilidad y Estadística** | Valor esperado y riesgo | `prob-expected-value` | `expected-value` | Esperanza matemática, varianza y desviación estándar |
| **Probabilidad y Estadística** | Distribución normal | `stat-distributions` | `normal-curve` | Puntajes $z$, regla 68–95% y sensibilidad a valores atípicos |
| **Cálculo y Geometría** | Derivada y pendiente | `calc-derivative-slope` | `derivative-slope` | Recta tangente y tasa instantánea de cambio $f'(x_0)$ |
| **Cálculo y Geometría** | Integral y área de Riemann | `calc-integral-area` | `integral-riemann` | Aproximación rectangular frente al área exacta bajo la curva |
| **Cálculo y Geometría** | Pitágoras y vectores | `geo-pythagoras-vectors` | `pythagoras-vector` | Normas, producto punto, ángulo y suma vectorial |
| **Cálculo y Geometría** | Ecuación cuadrática visual | `alg-quadratic-visual` | `quadratic-square` | Completar el cuadrado geométrico para hallar raíces reales |
| **Cálculo y Geometría** | Matrices y transformación 2D | `calc-matrices-2d` | `matrix-transform` | Vectores base $(\hat{i}, \hat{j})$, determinante y orientación |
| **Cálculo y Geometría** | Trigonometría unitaria | `applied-trigonometry` | `unit-circle-trig` | Seno, coseno y tangente en el círculo unitario por cuadrante |

> **Nota:** los 35 métodos se apoyan en **34 visualizadores SVG** (`sub-shopkeeper` y `sub-constant-diff` comparten `number-line-jump` con el discriminador `variant`).

---

## Los 4 Juegos Interactivos de Estudio

La sección **Juegos** (`src/pages/GamesPage.tsx`) entrena reflejos cognitivos, memoria de trabajo, sentido de magnitud y reconocimiento de patrones con récords persistentes (`gameHighScores`):

1. **Flash Mental (`flash-mental`)**: muestra una operación adaptada a tu Elo durante un tiempo configurable (`1.0s`, `1.5s`, `2.5s` o `4.0s`), la oculta para entrenar memoria de trabajo e incluye **Modo Voz** (`speechSynthesis` en `es-ES`), botón *Ver de nuevo (-50% pts)*, diagnóstico de errores y visualizador desplegable.
2. **Radar de Estimación (`estimation-radar`)**: retos de aproximación rápida con cronómetro de 12 s, slider táctil + campo numérico, puntuación por cercanía (`<2%` = 100 pts, `<5%` = 75 pts, `<10%` = 50 pts, `<20%` = 25 pts) y comparativa visual **tu estimación vs valor exacto** junto al truco mental.
3. **Match de Estrategias (`strategy-match`)**: tablero de 6 operaciones frente a 6 atajos/equivalencias barajados de forma independiente, cronómetro, combo, contador de errores y botón **Nuevo tablero infinito**.
4. **Duelo de Comparación (`quick-compare`)**: enfrenta dos expresiones en placas gemelas `.liquid-glass` para decidir `<`, `=` o `>` con botones táctiles o teclado (`ArrowLeft`, `ArrowDown` / `=`, `ArrowRight`), revelando valores reales y el atajo mental tras cada ronda.

---

## Construcción guiada, diagnóstico de errores y Elo adaptativo

- **Construcción guiada paso a paso (`StepCheckpoint`)**: en el Laboratorio y la práctica, el usuario puede comprobar valores intermedios antes de revelar el paso completo, fortaleciendo la comprensión estructural en lugar de la lectura pasiva.
- **Diagnóstico inteligente de errores (`diagnoseError`)**: analiza la respuesta del usuario frente al valor esperado y el método aplicado para señalar causas concretas (error de signo, decimal/magnitud, acarreo o equivocación de estrategia) con una recomendación práctica.
- **Rating Elo Adaptativo (`eloRating`)**: evoluciona con las sesiones adaptativas y juegos, clasificando al estudiante en 5 rangos (**Iniciado**, **Ágil**, **Avanzado**, **Estratega** y **Maestro**) y ajustando automáticamente la dificultad de los retos.

---

## Los modos del Dojo + Reto diario

El Dojo entrena criterio estratégico, velocidad y retención mediante **generación procedural infinita** y progresión por XP:

1. **Práctica guiada (`guided`)**: entrena cualquier método concreto paso a paso hasta consolidar su maestría.
2. **Detector de estrategia (`strategy`)**: analiza la operación y elige *qué método es más inteligente* antes de resolverla.
3. **Sprint cronometrado (`sprint`)**: rondas veloces contra el reloj para afinar agilidad y récords personales.
4. **Entrenamiento infinito (`infinite`)**: generador procedural configurable por pilares, métodos, dificultad (`1–5` o mixta) y decimales.
5. **Práctica adaptativa (`adaptive`)**: selecciona retos alineados con tu rating Elo actual.

Además, el **Reto diario (`daily`)** propone un desafío único cada día para mantener tu racha activa y obtener XP extra.

---

## Matemáticas de Vida Real

La vista **Vida Real** combina **6 simuladores interactivos** (descuentos encadenados, propinas y cuentas, IVA directo/inverso, interés compuesto y regla del 72, viajes/combustible y reescalado de recetas) con **Retos del Día a Día** procedurales e infinitos (`generateEverydayChallenges(12)`), filtrables por categoría y regenerables por lotes (**Lote #N**).

---

## Sistema óptico Liquid Glass

Inspirado en **Apple visionOS / macOS Tahoe**, Numera v3 Definitivo ofrece una interfaz luminosa, mineral y de alto contraste:

- **Dos atmósferas minerales**: **Pearl Daylight** (modo claro por defecto) y **Obsidian Smoked** (modo oscuro).
- **Cuatro superficies ópticas**: `.liquid-glass`, `.liquid-glass-strong`, `.liquid-glass-pill` y `.liquid-glass-inset`.
- **Tipografía editorial**: `Plus Jakarta Sans` para títulos (`.font-display`), `Inter` para lectura y `JetBrains Mono` con `tabular-nums` (`.font-mono-num`) exclusivamente en cifras.
- **Visualizaciones puras**: 34 componentes SVG nativos fluidos con `viewBox`, sin librerías pesadas de gráficos y con soporte para `prefers-reduced-motion`.
- **Chuleta mental imprimible**: `QuickCheatSheetModal` reúne los **35 métodos en 10 pilares** con su **Fórmula Maestra**, primer consejo práctico y ejemplo resuelto en modo de impresión limpio (`window.print()`).

---

## Analítica y progreso local

La vista **Progreso** almacena todo en `localStorage` (sin backend ni cuentas) e incluye:

- **Nivel y XP** con barra de progreso.
- **Rating Elo Adaptativo** con rango actual y progresión hacia el siguiente nivel.
- **Récords de Juegos Interactivos** (`bestScore`, `bestStreak`, `gamesPlayed` para los 4 juegos).
- **Gráfica SVG combinada** de Precisión y XP por sesión (soportando `Guiada`, `Estrategia`, `Sprint`, `Vida Real`, `Reto diario`, `Infinito`, `Juego` y `Adaptativo`).
- **Métodos por reforzar** priorizados por repaso espaciado y menor maestría.
- **Mapa de calor dinámico** de los **35 métodos en 10 pilares**.
- **Galería de logros** en 3 columnas con `AchievementToast` (incluyendo iconos `Gamepad2`, `BarChart2` y `TrendingUp`).
- Gestión completa de respaldo: **Exportar JSON**, **Importar JSON** y **Reiniciar progreso** con doble confirmación.

---

## Stack técnico y comandos locales

- **Frontend**: React 18 + TypeScript 5 (`strict: true`)
- **Build y dev server**: Vite 6
- **Estilos**: Tailwind CSS 4 + sistema óptico CSS Liquid Glass (`src/index.css`)
- **Iconografía**: `lucide-react`
- **Visualizaciones**: 34 SVG nativos fluidos (`viewBox`)
- **Pruebas**: Vitest 2 + `jsdom`
- **CI/CD**: GitHub Actions + GitHub Pages

```bash
npm ci
npm run dev
npm run typecheck
npm run test
npm run build
npm run preview
```

---

## Instalar en iPhone (PWA Offline)

1. Abre **https://juanxrgn.github.io/numera-math/** en **Safari**.
2. Pulsa **Compartir** → **«Añadir a pantalla de inicio»** → **Añadir**.
3. Se abre a pantalla completa con su icono Liquid Glass, guarda todo tu progreso localmente en tu iPhone y funciona incluso sin conexión.

---

## Documentación adicional y licencia

Consulta [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) para revisar la arquitectura modular, los 34 contratos `VisualPayload`, el motor de juegos, el diagnóstico de errores, el Elo adaptativo y la guía para ampliar el catálogo.

Distribuido bajo licencia [MIT](LICENSE) — © 2026 [juanxrgn](https://github.com/juanxrgn).
