# STS Calculate

Conversor universal de unidades e calculadora técnica da Smart Temp Systems.
Princípio: **apenas conversões e cálculos determinísticos** — sem previsões, IA ou valores presumidos.

## Estrutura

```
packages/engine   Motor TypeScript puro (sem dependências de runtime, sem UI, sem backend)
apps/web          App PWA (F3): TypeScript puro, offline, PT/EN
supabase/         Serviço de taxas de câmbio do BCE (código pronto, não implementado)
docs/             Decisões técnicas (ADR)
```

## Estado

| Fase | Estado |
|---|---|
| F0 Fundações | ✅ concluída |
| F1 Motor de conversão (17 grupos) | ✅ concluída |
| F2 Motor de fórmulas (32 fichas) | ✅ concluída |
| Moeda (BCE + manual) e categoria Dia a dia | ✅ concluída |
| **Total** | **349 testes a passar** |
| F3 App PWA | ✅ primeira versão — 19 cenários de ponta a ponta no browser |
| F4 Biblioteca · F5 QA | ⏳ (base da biblioteca já na App) |

## Comandos

```bash
pnpm install
pnpm test        # compila e corre todos os testes
pnpm typecheck
```

Requer Node ≥ 22.

## Garantias do motor

- **Aritmética racional exata (BigInt).** 0,1 + 0,2 = 0,3. Nenhum cálculo usa vírgula flutuante.
- **Fatores exatos**, escritos a partir das definições (pé = 0,3048 m, libra = 0,453 592 37 kg, gₙ, BTU IT…), nunca valores arredondados.
- **π é a única constante irracional** (rotação). O resultado é marcado `exact: false` só quando π não se cancela (rpm → rad/s); rpm → °/s continua exato.
- **Arredondamento só na apresentação**, half-even (ISO 80000-1), em algarismos significativos ou casas decimais.
- **Validações:** zero absoluto, pressão absoluta negativa, grandezas não negativas, unidades incompatíveis.
- **Mesma dimensão ≠ mesma grandeza:** binário ≠ energia; Hz ≠ rpm; temperatura ≠ diferença de temperatura.
- **Pressão absoluta ↔ relativa** só com a pressão atmosférica indicada explicitamente.
- **Entrada estrita:** PT usa vírgula, EN usa ponto; o outro separador é recusado (evita "1.500" ambíguo).

## Testes

- Valores de referência do **NIST SP 811, Anexo B** (exatos ou aos algarismos publicados).
- **Ida e volta A→B→A exata** e transitividade via SI, para todos os pares de unidades de cada grandeza.
- **Consistência** das unidades compostas (psi = lbf/in², kt = NM/h, TR = 12 000 BTU/h…) e das dimensões.
- **Integridade do catálogo:** IDs únicos, textos PT/EN, fontes, mensagens de erro.

## Motor de fórmulas (F2)

- **32 fichas, 7 categorias, 15 variantes, 142 formas de resolver.** Cada ficha resolve qualquer variável: o motor escolhe a forma de resolver pelas entradas indicadas e diz exatamente o que falta (`MISSING_INPUT: d, θ`).
- **Validação dimensional no arranque:** cada ficha declara as suas equações dimensionais; uma definição inconsistente impede o motor de arrancar.
- **Validação dimensional na entrada:** cada variável aceita só unidades da sua grandeza (ΔT só aceita diferenças de temperatura, nunca °C absolutos).
- **Restrições físicas:** positivos, intervalos (cos φ ≤ 1, η ≤ 100 %, 0° ≤ θ ≤ 180°), zero absoluto, desigualdade triangular, haste < êmbolo, divisões por zero e raízes negativas — sempre com mensagem clara em PT/EN.
- **Pressão:** as fichas trabalham com pressão relativa; unidades absolutas são recusadas.
- **Precisão:** resultados exatos quando possível; com √, cos ou π, aproximação com 60 algarismos e garantia de 40 (`reliableDigits`).
- **Testes:** 144 casos resolvidos à mão (≥3 por ficha, sempre com um caso de erro), valores irracionais verificados contra uma implementação independente (Python decimal), velocidade do som verificada contra a ICAO, e um teste de coerência que obriga todas as formas de resolver de cada ficha a concordar entre si.

## Moeda

- 30 moedas da tabela de referência do BCE; taxa automática (BCE) ou manual.
- `parseEcbDailyXml` lê o ficheiro do BCE de forma estrita; `convertWithEcb` faz câmbio direto ou cruzado via EUR, de forma exata sobre os valores publicados, e devolve fonte, data, idade, aviso de desatualização e algarismos significativos com sentido.
- `convertWithManualRate` para taxas escritas pelo utilizador; `roundToMinorUnits` arredonda às casas da moeda (ISO 4217).

## Dia a dia

37 fichas no total: às 32 técnicas juntam-se Percentagem, Variação percentual, Aumento/desconto/valor original, Margem e markup, Regra de três.
