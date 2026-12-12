# ADR-001 — Decisões de fundação

Data: 12/12/2026 · Estado: aceite

| # | Decisão | Motivo |
|---|---|---|
| 1 | Monorepo pnpm: `packages/engine` + `apps/web` | O motor é testável e reutilizável sem a UI (V2+ sensores, STS Core). |
| 2 | Motor sem dependências de runtime | Fiabilidade, funcionamento offline, sem riscos de terceiros. |
| 3 | Aritmética racional BigInt (em vez de decimal.js) | Exatidão total: fatores definidos não perdem precisão; ida e volta sem erro. |
| 4 | π com 50 casas e expoente de π seguido no fator | Só se aproxima quando π não se cancela, e isso é sinalizado. |
| 5 | Grandeza (kind) separada de dimensão | Bloquear conversões sem sentido (N·m ↔ J, Hz ↔ rpm). |
| 6 | Temperatura e diferença de temperatura como grandezas distintas | Evitar o erro clássico 10 °C → 50 °F quando se queria ΔT. |
| 7 | Pressão abs/rel: a atmosfera nunca é assumida | Princípio "sem valores presumidos". |
| 8 | Leitura de números estrita por idioma | Evita a ambiguidade 1.500 / 1,500. |
| 9 | Arredondamento half-even só na apresentação | ISO 80000-1; o valor interno nunca é arredondado. |
| 10 | IDs internos em inglês e estáveis; textos em PT e EN | i18n desde o início; IDs nunca mudam depois de publicados (favoritos/histórico). |
| 11 | PWA (decidido 12/12/2026) | Uma base para computador e telemóvel, offline; nativa mais tarde via Capacitor. |
| 12 | Repositório e deploy isolados | Zero interferência com STS Cold, Staging e Live. |

## Exclusões deliberadas do catálogo V1
- Mach: é fórmula (depende da temperatura) — ficha `avi.mach` na F2.
- Mês e ano: sem duração fixa.
- Acre de agrimensura dos EUA: obsoleto desde 2023; usa-se o acre internacional.
- Polegada de água, kgf por unidades não normalizadas: dependem de convenções de temperatura.
