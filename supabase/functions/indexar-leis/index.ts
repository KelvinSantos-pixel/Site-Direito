// JurIA — função "indexar-leis": monta a base pesquisável (RAG) a partir do leis.json publicado.
// Divide cada artigo em trechos, gera embeddings no Gemini e grava em public.leis_trechos.
// Só trabalha enquanto a base estiver incompleta; depois disso responde "já indexado" (evita gasto de cota).
// Retoma de onde parou: chame de novo até "faltam: 0".

const FONTE = Deno.env.get("LEIS_URL") ?? "https://kelvinsantos-pixel.github.io/Site-Direito/leis.json";
const MODELOS_EMB = ["gemini-embedding-001", "text-embedding-004"];
const DIM = 768;
const LOTE = 50;
const MAX_POR_EXEC = 250; // rodadas menores evitam WORKER_RESOURCE_LIMIT
const LIMITE_MS = 110_000;
const ROTULO: Record<string, string> = { CF: "CF", ADCT: "ADCT", L9868: "Lei 9.868/1999", L9882: "Lei 9.882/1999", CPP: "CPP" };

type Trecho = { lei: string; art: string; ref: string; texto: string; url: string };

function dividir(lei: string, art: string, texto: string, url: string): Trecho[] {
  const base = `${ROTULO[lei] ?? lei}, art. ${art}`;
  if (texto.length <= 1500) return [{ lei, art, ref: base, texto, url }];
  const linhas = texto.split("\n");
  const caput = linhas[0];
  const unidades: { marca: string; linhas: string[] }[] = [];
  let atual: { marca: string; linhas: string[] } = { marca: "", linhas: [] };
  for (const l of linhas.slice(1)) {
    const inc = /^([IVXLC]+)\s*[-–—]/.exec(l), par = /^§\s*(\d+)/.exec(l), uni = /^Par[aá]grafo [uú]nico/i.test(l);
    if (inc || par || uni) {
      if (atual.linhas.length) unidades.push(atual);
      atual = { marca: inc ? inc[1] : par ? `§ ${par[1]}º` : "parágrafo único", linhas: [l] };
    } else atual.linhas.push(l);
  }
  if (atual.linhas.length) unidades.push(atual);
  return unidades.map((u) => ({
    lei, art, url,
    ref: u.marca ? `${base}, ${u.marca}` : base,
    texto: (u.marca ? caput + "\n" : "") + u.linhas.join("\n"),
  }));
}

// descobre, na própria conta, quais modelos fazem embedding (os nomes mudam com o tempo)
let MODELOS_CONTA: string[] | null = null;
async function modelosEmbedding(chave: string): Promise<string[]> {
  if (MODELOS_CONTA) return MODELOS_CONTA;
  const lista: string[] = [];
  let pg = "";
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200${pg ? "&pageToken=" + pg : ""}`, { headers: { "x-goog-api-key": chave } });
    if (!r.ok) break;
    const d = await r.json();
    for (const m of d.models ?? []) if ((m.supportedGenerationMethods ?? []).includes("embedContent")) lista.push(String(m.name).replace(/^models\//, ""));
    if (!d.nextPageToken) break; pg = d.nextPageToken;
  }
  MODELOS_CONTA = [...MODELOS_EMB.filter((m) => lista.includes(m)), ...lista.filter((m) => !MODELOS_EMB.includes(m))];
  console.log("modelos de embedding da conta:", MODELOS_CONTA.join(", "));
  return MODELOS_CONTA;
}

async function embeddings(chave: string, textos: string[]): Promise<number[][]> {
  const modelos = await modelosEmbedding(chave);
  if (!modelos.length) throw new Error("a conta não lista modelos de embedding");
  for (const m of modelos) {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:batchEmbedContents`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify({ requests: textos.map((t) => ({ model: `models/${m}`, content: { parts: [{ text: t.slice(0, 8000) }] }, taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: DIM })) }),
      });
      if (r.status === 404 || r.status === 400) { console.error("embedding", m, r.status, (await r.text()).slice(0, 200)); break; }
      if (r.status === 429) { const motivo = (await r.text()).slice(0, 400); console.error("embedding", m, 429, motivo); throw new Error("cota de embedding esgotada: " + motivo); }
      if (r.status === 503) { await r.body?.cancel(); await new Promise((ok) => setTimeout(ok, 15000)); continue; }
      if (!r.ok) throw new Error(`embedding ${m} ${r.status}: ${(await r.text()).slice(0, 300)}`);
      const d = await r.json();
      return d.embeddings.map((e: { values: number[] }) => e.values);
    }
  }
  throw new Error("nenhum modelo de embedding funcionou: " + modelos.join(", "));
}

Deno.serve(async () => {
  try { return await indexar(); } catch (e) { console.error("indexar", String(e)); return Response.json({ erro: String(e).slice(0, 500) }, { status: 500 }); }
});

async function indexar(): Promise<Response> {
  const t0 = Date.now();
  const chave = Deno.env.get("GEMINI_API_KEY"), url = Deno.env.get("SUPABASE_URL"), srv = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!chave || !url || !srv) return Response.json({ erro: "configuração incompleta" }, { status: 503 });
  const db = (path: string, init: RequestInit = {}) => fetch(`${url}/rest/v1/${path}`, {
    ...init, headers: { apikey: srv, Authorization: `Bearer ${srv}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });

  const leis = (await (await fetch(FONTE)).json()).leis as Record<string, { url: string; artigos: Record<string, string> }>;
  const todos: Trecho[] = [];
  for (const [lei, L] of Object.entries(leis)) for (const [art, texto] of Object.entries(L.artigos)) todos.push(...dividir(lei, art, texto, L.url));

  // a API devolve no máximo 1000 linhas por pedido: lê tudo em páginas, senão refaz (e paga) o que já existe
  const chaveDe = (t: { lei: string; ref: string; texto: string }) => `${t.lei}|${t.ref}|${t.texto}`;
  const feitos = new Set<string>();
  for (let desde = 0; ;) {
    const resp = await db(`leis_trechos?select=lei,ref,texto&order=lei,ref,texto&limit=1000&offset=${desde}`);
    if (!resp.ok) throw new Error("leitura da base: " + (await resp.text()).slice(0, 200));
    const pagina = (await resp.json()) as { lei: string; ref: string; texto: string }[];
    if (!pagina.length) break;
    for (const x of pagina) feitos.add(chaveDe(x));
    desde += pagina.length;
  }
  // um mesmo artigo pode ter trechos de mesma referência e textos diferentes; iguais entram uma vez só
  const faltando = [...new Map(todos.map((t) => [chaveDe(t), t])).values()].filter((t) => !feitos.has(chaveDe(t)));
  if (!faltando.length) return Response.json({ status: "já indexado", total: todos.length });

  let gravados = 0;
  for (let i = 0; i < Math.min(faltando.length, MAX_POR_EXEC) && Date.now() - t0 < LIMITE_MS; i += LOTE) {
    const lote = faltando.slice(i, i + LOTE);
    const vetores = await embeddings(chave, lote.map((t) => `${t.ref}\n${t.texto}`));
    const linhas = lote.map((t, k) => ({ ...t, embedding: `[${vetores[k].join(",")}]` }));
    const r = await db("leis_trechos", { method: "POST", body: JSON.stringify(linhas), headers: { Prefer: "return=minimal" } });
    if (!r.ok) return Response.json({ erro: "gravação", detalhe: (await r.text()).slice(0, 300), gravados }, { status: 500 });
    gravados += lote.length;
  }
  return Response.json({ status: "ok", gravados, faltam: faltando.length - gravados, total: todos.length, modelo: MODELOS_CONTA?.[0] });
}
