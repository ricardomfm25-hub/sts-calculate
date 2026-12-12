# ADR-002 — Motor de fórmulas

Data: 12/12/2026 · Estado: aceite

| # | Decisão | Motivo |
|---|---|---|
| 1 | Solvers explícitos por variável (sem álgebra simbólica) | Determinístico, auditável linha a linha; sem raízes ambíguas. |
| 2 | Escolha do solver pelas entradas; entradas a mais são ignoradas e reportadas | O utilizador vê o que foi usado; nunca há combinações silenciosas. |
| 3 | Verificação dimensional declarada por ficha e validada no arranque | Um erro de definição impede o arranque em vez de dar resultados errados. |
| 4 | Ângulo ignorado na verificação dimensional, mas seguido nas unidades | rad é adimensional no SI; rpm ↔ rad/s continua com 2π explícito. |
| 5 | Grandezas auxiliares (ângulo, razão, calor específico, coef. dilatação, gradiente, Mach) fora dos 17 grupos | Necessárias às fórmulas sem alterar o conversor. |
| 6 | Base do ângulo em graus | Permite cos exato em 0°, 60°, 90°, 120°, 180°… |
| 7 | Aproximações com 60 algarismos, garantia publicada de 40 | Margem enorme sobre π (50 casas); a UI nunca mostra mais de 40. |
| 8 | Fórmulas de pressão só em relativa; unidades absolutas recusadas | Evita tratar psia como psig sem aviso. |
| 9 | Sem valores por defeito nas entradas (θ, cos φ, temperatura…) | Princípio "sem valores presumidos": o motor exige-os. |
| 10 | Constantes visíveis no resultado (gₙ, γ, R) com fonte | Rastreabilidade. |
