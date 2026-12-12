# STS Calculate

Conversor universal de unidades e calculadora técnica da Smart Temp Systems.
Princípio: **apenas conversões e cálculos determinísticos** — sem previsões, IA ou valores presumidos.

## Estrutura

```
packages/engine   Motor TypeScript puro (sem dependências de runtime, sem UI, sem backend)
apps/web          App PWA (F3 — ainda por construir)
docs/             Decisões técnicas (ADR)
```

## Estado

| Fase | Estado |
|---|---|
| F0 Fundações | ✅ concluída |
| F1 Motor de conversão (17 grupos) | ✅ concluída — 110 testes, cobertura de linhas 98,8 % |
| F2 Motor de fórmulas (32 fichas) | ⏳ seguinte |
| F3 App PWA · F4 Biblioteca · F5 QA | ⏳ |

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
