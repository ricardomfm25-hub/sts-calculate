// STS Calculate · função "ecb-rates" (Supabase Edge Function, Deno)
//
// GET  → devolve o último ficheiro diário do BCE guardado: { source, ref_date, fetched_at, payload }
// POST → (agendado, com a chave de serviço) vai buscar o ficheiro ao BCE e guarda-o se for novo.
//
// A função NÃO interpreta as taxas: só verifica que a resposta tem o formato esperado e a data.
// A interpretação estrita é do motor (parseEcbDailyXml), na App, para haver uma única fonte de verdade.
import { createClient } from "jsr:@supabase/supabase-js@2";

const ECB_DAILY = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey",
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS, ...extra } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "server_not_configured" }, 500);
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  if (req.method === "GET") {
    const { data, error } = await db
      .from("fx_snapshots").select("source, ref_date, fetched_at, payload")
      .eq("source", "ECB").order("ref_date", { ascending: false }).limit(1).maybeSingle();
    if (error) return json({ error: "read_failed" }, 502);
    if (!data) return json({ error: "no_data_yet" }, 404);
    // Cache curta: o BCE publica uma vez por dia útil (~16:00 CET).
    return json(data, 200, { "Cache-Control": "public, max-age=900" });
  }

  if (req.method === "POST") {
    // Só o agendamento (chave de serviço) pode pedir atualização.
    if (req.headers.get("authorization") !== `Bearer ${serviceKey}`) return json({ error: "forbidden" }, 403);
    const res = await fetch(ECB_DAILY, { headers: { Accept: "application/xml" } });
    if (!res.ok) return json({ error: "ecb_unavailable", status: res.status }, 502);
    const payload = await res.text();
    const date = /<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>/.exec(payload)?.[1];
    const looksValid = date !== undefined && /<Cube\s+currency=["'][A-Z]{3}["']\s+rate=["'][\d.]+["']\s*\/>/.test(payload);
    if (!looksValid || payload.length < 200 || payload.length > 20000) return json({ error: "unexpected_format" }, 502);
    const { error } = await db.from("fx_snapshots").upsert(
      { source: "ECB", ref_date: date, payload },
      { onConflict: "source,ref_date", ignoreDuplicates: true },
    );
    if (error) return json({ error: "write_failed" }, 502);
    return json({ ok: true, ref_date: date });
  }

  return json({ error: "method_not_allowed" }, 405);
});
