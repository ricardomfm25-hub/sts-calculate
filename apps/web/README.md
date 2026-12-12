# apps/web — STS Calculate PWA

A construir na fase F3, sobre `@sts/calculate-engine`.

Requisitos já decididos:
- PWA instalável, funcional offline (service worker com cache de todos os recursos).
- Idiomas PT e EN; separador decimal conforme o idioma.
- Ecrã inicial: pesquisa, favoritos, recentes, 7 categorias de fórmulas e 17 grupos de conversão.
- Favoritos e histórico só no dispositivo (IndexedDB), sem conta nem backend.
- Mostrar sempre: unidade, "≈" quando o resultado não é exato, notas/condições da unidade.
