# ADR-003 — Moeda e cálculos do dia a dia

Data: 12/12/2026 · Estado: aceite

## Moeda

| # | Decisão | Motivo |
|---|---|---|
| 1 | Taxas automáticas do BCE **e** taxa manual | Conveniência com transparência; a taxa manual dá um cálculo 100 % determinístico. |
| 2 | Só moedas físicas na V1 (30 do BCE) | Criptomoedas exigem fornecedor com licença comercial; reavaliar mais tarde. |
| 3 | O motor nunca guarda nem inventa taxas | Recebe uma tabela (BCE) ou uma taxa manual; devolve sempre fonte, data e idade. |
| 4 | Leitura estrita do XML do BCE | Qualquer valor inválido rejeita a tabela inteira; mantém-se a última válida. |
| 5 | Algarismos significativos limitados aos da taxa | Não mostrar mais precisão do que a fonte publica. |
| 6 | Aviso de taxa desatualizada após 4 dias | Cobre fins de semana e feriados TARGET sem falsos alarmes. |
| 7 | Serviço próprio (Supabase) guarda o ficheiro do BCE tal como publicado | O BCE não serve a App diretamente; a interpretação fica no motor (fonte única). |
| 8 | Projeto Supabase separado | Zero interferência com STS Cold, Staging e Live. |
| 9 | A App indica que as taxas do BCE são só informativas | É a própria indicação do BCE. |

## Dia a dia (categoria nova, 5 fichas)

Percentagem · Variação percentual · Aumento, desconto e valor original · Margem e markup · Regra de três simples.

- Grandeza auxiliar `number` (valores sem unidade física: preços, quantidades).
- Nenhuma taxa assumida (IVA, desconto): o utilizador indica sempre.
- Avisos para os erros comuns: pontos percentuais vs %, tirar IVA, margem vs markup.
