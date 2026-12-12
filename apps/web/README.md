# apps/web — STS Calculate PWA

App instalável e offline, em TypeScript puro, sem dependências de runtime. Usa diretamente o motor
`@sts/calculate-engine` (carregado no browser por import map).

## Comandos

```bash
pnpm --filter @sts/calculate-web build   # gera dist/
pnpm --filter @sts/calculate-web test    # build + verificação estática (imports, CSP, manifesto, service worker)
pnpm --filter @sts/calculate-web serve   # http://127.0.0.1:4173/
node apps/web/scripts/e2e.mjs [capturas] # testes no browser (requer playwright + Chromium)
```

## Ecrãs

Início (pesquisa, favoritos, recentes, 18 grupos) · Conversor (17 grupos, todas as unidades, abs/rel com atmosfera explícita) ·
Fórmulas (as 37 fichas, geradas a partir das definições do motor) · Moeda (BCE + taxa manual) · Biblioteca (definição exata e fonte de cada unidade) · Definições.

## Segurança e fiabilidade

- Content Security Policy restrita (só scripts próprios; import map por hash).
- Nenhum texto do utilizador é inserido como HTML.
- Favoritos, recentes e definições só no dispositivo (localStorage, com tolerância a falhas).
- Service worker com pré-cache de todos os ficheiros e versão por hash do conteúdo.
- `config.js` → `ratesUrl`: endereço do serviço de taxas (vazio até o serviço Supabase ser implementado).
