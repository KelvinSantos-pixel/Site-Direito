// Entenda a Decisão — função "explicar" (Supabase Edge Function, Deno).
// Recebe o texto de uma decisão do STF e devolve respostas em linguagem simples, geradas pelo Gemini.
// A chave fica no segredo GEMINI_API_KEY (nunca no código nem na página).
//
// Segredos/variáveis:
//   GEMINI_API_KEY   (obrigatório) chave do Google AI Studio — projeto SEM faturamento ativado
//   GEMINI_MODEL     (opcional)  modelo preferido; se faltar ou não existir, usa a lista abaixo
//   ALLOWED_ORIGINS  (opcional)  lista separada por vírgula; padrão: GitHub Pages do Kelvin + localhost

const MODELOS_PADRAO = ["gemini-3.5-flash", "gemini-3.5-flash-lite"]; // tenta em ordem; o 1º disponível na conta é usado
const MAX_CHARS = 120_000;
const MIN_CHARS = 300;

const PERGUNTAS = [
  ["processo", "Qual é o processo (classe e número)?"],
  ["autor", "Quem entrou com a ação ou o recurso?"],
  ["contra", "Contra quem ou contra o quê?"],
  ["tema", "Qual é o tema em discussão?"],
  ["motivo", "Por que entraram? Quais argumentos e quais artigos da Constituição foram citados?"],
  ["relator", "Quem é o relator?"],
  ["decisao", "O que foi decidido?"],
  ["natureza", "A decisão é provisória (liminar/cautelar) ou definitiva (mérito)? É individual (monocrática) ou do colegiado?"],
  ["placar", "Houve votação? Qual o placar e quem divergiu?"],
  ["efeitos", "O que muda na prática e quais os próximos passos?"],
] as const;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    resumo: { type: "STRING" },
    respostas: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          resposta: { type: "STRING" },
          trecho: { type: "STRING" },
          encontrado: { type: "BOOLEAN" },
        },
        required: ["id", "resposta", "trecho", "encontrado"],
      },
    },
    termos: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { termo: { type: "STRING" }, explicacao: { type: "STRING" } },
        required: ["termo", "explicacao"],
      },
    },
  },
  required: ["resumo", "respostas", "termos"],
};

function instrucoes(texto: string) {
  return `Você explica decisões do Supremo Tribunal Federal (STF) para pessoas leigas, em português do Brasil.

REGRAS OBRIGATÓRIAS:
- Use SOMENTE o texto da decisão abaixo. Não use conhecimento externo, não invente nomes, números, datas ou artigos.
- Para cada pergunta, escreva "resposta" em 1 a 3 frases curtas, linguagem simples, explicando termos jurídicos entre parênteses.
- Em "trecho", copie LITERALMENTE (caractere por caractere, até 300 caracteres) a parte do texto que comprova a resposta.
- Se a decisão não traz a informação: encontrado=false, resposta="Não consta neste texto.", trecho="".
- Não dê opinião sobre a decisão nem sobre as pessoas. Atribua alegações a quem as fez.
- "resumo": 2 a 3 frases dizendo o essencial da decisão.
- "termos": até 6 termos jurídicos que aparecem no texto, cada um com explicação simples de 1 frase.
- Use exatamente estes ids e perguntas:
${PERGUNTAS.map(([id, p]) => `  - ${id}: ${p}`).join("\n")}

TEXTO DA DECISÃO:
"""
${texto}
"""`;
}

function cors(origem: string | null) {
  const permitidas = (Deno.env.get("ALLOWED_ORIGINS") ??
    "https://kelvinsantos-pixel.github.io,http://localhost:8766,http://127.0.0.1:8766").split(",").map((s) => s.trim());
  const ok = origem && (permitidas.includes(origem) || /^http:\/\/[a-z0-9.-]*localhost:\d+$/.test(origem));
  return {
    "Access-Control-Allow-Origin": ok ? origem! : permitidas[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, h: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8" } });
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ erro: "metodo" }, 405, h);

  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) return json({ erro: "sem_chave", mensagem: "A chave do Gemini ainda não foi configurada." }, 503, h);

  let texto = "";
  try {
    const corpo = await req.json();
    texto = String(corpo?.texto ?? "").replace(/\u0000/g, "").trim();
  } catch {
    return json({ erro: "entrada", mensagem: "Envie um JSON com o campo texto." }, 400, h);
  }
  if (texto.length < MIN_CHARS) return json({ erro: "curto", mensagem: "Cole o texto completo da decisão." }, 400, h);
  if (texto.length > MAX_CHARS) return json({ erro: "longo", mensagem: "Texto muito longo. Cole a ementa, o relatório e a parte final (dispositivo)." }, 413, h);

  const modelos = [Deno.env.get("GEMINI_MODEL"), ...MODELOS_PADRAO].filter((m): m is string => !!m);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  const corpoIA = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: instrucoes(texto) }] }],
    generationConfig: { temperature: 0.1, responseMimeType: "application/json", responseSchema: SCHEMA },
  });
  try {
    let r!: Response, modelo = "";
    for (const m of modelos) {
      modelo = m;
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: corpoIA,
        signal: ctrl.signal,
      });
      if (r.status !== 404 && r.status !== 503) break; // 404 = modelo inexistente; 503 = sobrecarregado: tenta o próximo
      console.error("modelo indisponível:", m, r.status);
      await r.body?.cancel();
    }
    if (r.status === 429) return json({ erro: "limite", mensagem: "Limite do serviço gratuito atingido. Tente mais tarde." }, 429, h);
    if (r.status === 503) return json({ erro: "ocupado", mensagem: "A IA do Google está sobrecarregada neste momento. Tente de novo em 1 minuto." }, 503, h);
    if (!r.ok) {
      console.error("gemini", r.status, (await r.text()).slice(0, 500));
      return json({ erro: "ia", mensagem: "A IA não respondeu agora. Tente de novo em instantes." }, 502, h);
    }
    const dados = await r.json();
    const bruto = dados?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    let saida;
    try { saida = JSON.parse(bruto); } catch {
      return json({ erro: "formato", mensagem: "A IA respondeu fora do formato. Tente de novo." }, 502, h);
    }
    return json({ modelo, perguntas: PERGUNTAS.map(([id, pergunta]) => ({ id, pergunta })), ...saida }, 200, h);
  } catch (e) {
    const abortou = e instanceof DOMException && e.name === "AbortError";
    return json({ erro: abortou ? "tempo" : "rede", mensagem: abortou ? "A IA demorou demais. Tente com um texto menor." : "Falha de conexão com a IA." }, 504, h);
  } finally {
    clearTimeout(timer);
  }
});
