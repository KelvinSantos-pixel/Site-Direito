// buscar-stf: acha as decisões de um processo no portal do STF e entrega o PDF oficial. Não usa IA.
//   { classe, numero } -> { processo, link, pecas: [{ id, data, tipo, descricao }] }
//   { peca }           -> o PDF da peça
// Só acessa endereços fixos do portal.stf.jus.br; a entrada é uma classe da lista e números.
const B = "https://portal.stf.jus.br/processos/";
const CLASSES = ["ADI", "ADPF", "ADC", "ADO", "RE", "ARE", "HC", "RHC", "MS", "Rcl", "Pet", "Inq", "AP", "MI", "ACO"];
const MAX_PDF = 8_000_000;

const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && (o === "https://kelvinsantos-pixel.github.io" || /^http:\/\/([a-z0-9.-]*localhost|127\.0\.0\.1):\d+$/.test(o)) ? o : "https://kelvinsantos-pixel.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});

async function dentroDoLimite(): Promise<boolean> {
  const url = Deno.env.get("SUPABASE_URL"), srv = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${url}/rest/v1/rpc/busca_consumir`, {
    method: "POST",
    headers: { apikey: srv!, Authorization: `Bearer ${srv}`, "Content-Type": "application/json" },
    body: JSON.stringify({ limite: 300 }),
  });
  return r.ok && (await r.json()) === true;
}
const stf = (caminho: string) => fetch(B + caminho, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(40_000) });
const limpo = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ mensagem: "Método não aceito." }, 405);
  try {
    const c = await req.json().catch(() => ({}));
    const peca = String(c?.peca ?? ""), numero = String(c?.numero ?? "").replace(/\./g, "");
    const classe = CLASSES.find((x) => x.toLowerCase() === String(c?.classe ?? "").toLowerCase());
    if (peca ? !/^\d{6,14}$/.test(peca) : !(classe && /^\d{1,8}$/.test(numero))) return json({ mensagem: "Informe a classe e o número do processo." }, 400);
    if (!(await dentroDoLimite())) return json({ mensagem: "O limite diário de buscas deste site foi atingido. Cole o texto da decisão." }, 429);

    if (peca) {
      const r = await stf(`downloadPeca.asp?id=${peca}&ext=.pdf`);
      const pdf = new Uint8Array(await r.arrayBuffer());
      if (!r.ok || String.fromCharCode(...pdf.slice(0, 4)) !== "%PDF") return json({ mensagem: "O portal do STF não entregou o PDF desta peça." }, 502);
      if (pdf.length > MAX_PDF) return json({ mensagem: "Este PDF é grande demais. Cole as partes principais." }, 413);
      return new Response(pdf, { headers: { ...h, "Content-Type": "application/pdf" } });
    }

    const p = await stf(`listarProcessos.asp?classe=${classe}&numeroProcesso=${numero}`);
    const incidente = /detalhe\.asp\?incidente=(\d+)/.exec(p.url)?.[1];
    await p.body?.cancel();
    if (!incidente) return json({ mensagem: `Não encontrei ${classe} ${numero} no portal do STF.` }, 404);
    const r = await stf(`abaAndamentos.asp?incidente=${incidente}&imprimir=`);
    if (!r.ok) return json({ mensagem: "O portal do STF não respondeu. Tente de novo." }, 502);
    const html = await r.text();
    const pecas: { id: string; data: string; tipo: string; descricao: string }[] = [];
    const vistos = new Set<string>();
    // a lista vem da mais recente para a mais antiga
    for (let i = html.indexOf('class="andamento-item"'); i >= 0 && pecas.length < 25;) {
      const j = html.indexOf('class="andamento-item"', i + 1);
      const item = html.slice(i, j < 0 ? html.length : j).replace(/<svg[\s\S]*?<\/svg>/g, "");
      for (const m of item.matchAll(/href="downloadPeca\.asp\?id=(\d+)&(?:amp;)?ext=\.pdf"[^>]*>([\s\S]*?)<\/a>/g)) {
        const tipo = limpo(m[2]);
        if (!/decis|despacho|ac[óo]rd|inteiro teor/i.test(tipo) || vistos.has(m[1]) || pecas.length >= 25) continue;
        vistos.add(m[1]);
        pecas.push({
          id: m[1], tipo,
          data: /andamento-data[^>]*>\s*([\d/]+)/.exec(item)?.[1] ?? "",
          descricao: limpo(/col-md-9 p-0">([\s\S]*?)<\/div>/.exec(item)?.[1] ?? "").slice(0, 140),
        });
      }
      i = j;
    }
    return json({ processo: `${classe} ${numero}`, link: `${B}detalhe.asp?incidente=${incidente}`, pecas });
  } catch (e) {
    console.error("buscar-stf", String(e).slice(0, 300));
    return json({ mensagem: "Não foi possível consultar o portal do STF agora." }, 502);
  }
});
