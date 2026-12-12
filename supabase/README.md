# Supabase · serviço de taxas de câmbio

**Estado: código pronto, NÃO implementado.** Requer aprovação e um projeto Supabase próprio do STS Calculate
(nunca STS Cold, Staging ou Live).

## Como funciona

1. Uma vez por dia útil, depois das 16:00 CET (publicação do BCE), um agendamento chama `POST /ecb-rates` com a chave de serviço.
2. A função vai buscar `eurofxref-daily.xml` ao BCE, confirma o formato e guarda-o **tal como publicado** em `fx_snapshots`.
3. A App chama `GET /ecb-rates`, guarda a resposta no dispositivo (funciona offline) e lê-a com `parseEcbDailyXml` do motor, que rejeita qualquer tabela corrompida.
4. A App mostra sempre a fonte, a data de referência e a idade da taxa, e permite escrever uma taxa manual.

## Implementação (quando aprovada)

```bash
supabase link --project-ref <projeto-sts-calculate>
supabase db push                       # cria fx_snapshots com RLS (só leitura pública)
supabase functions deploy ecb-rates
```

Agendamento (pg_cron + pg_net), por exemplo às 15:30 UTC de segunda a sexta:

```sql
select cron.schedule('ecb-rates-daily', '30 15 * * 1-5', $$
  select net.http_post(
    url     := 'https://<projeto>.supabase.co/functions/v1/ecb-rates',
    headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.service_role_key'))
  );
$$);
```

## Notas

- O BCE indica que as taxas de referência são **apenas informativas** e desaconselha o seu uso em transações. A App diz isso ao utilizador.
- Criptomoedas: fora da V1 (decisão de 12/12/2026). Reavaliar com um fornecedor com licença comercial.
