# CONTEXTO — Supremo Hoje (portal + JurIA)

## Produto unificado (02/12/2026)
- 03/12: o nome "JurIA" deu lugar a "Júri Acadêmico" (pedido do Kelvin). A página é `entenda.html` (`juria.html` redireciona); a função no Supabase continua `juria` por ser interna.
- Um produto, um repositório (`Site-Direito`). `entenda-a-decisao` só redireciona para `juria.html`.
- `index.html`: portal; dados em `<script id="data">`; menu em `NAV`; o painel Administrar regrava só este arquivo.
- `juria.html`: ferramenta. Menu copiado do `NAV` (mudou um, mudar o outro). Lê os processos do `index.html` para ligar às fichas.
- Visual único: creme + azul-marinho, sem modo escuro.
- Enviar PDF desativado em 02/12/2026 a pedido do Kelvin (`hidden` no botão; o código continua).
- Abaixo, o histórico da JurIA: onde está `index.html`, hoje é `juria.html`.


Parte do Supremo Hoje: cola-se a decisão do STF → respostas simples com trecho conferido.
- `index.html`: página única. `CONFIG` (api/apikey) vazio = só regras + exemplo. Funções: `regras()` (sem IA), `confere()` (trecho existe no texto), `mostrar()`, `EXEMPLO`/`EXEMPLO_IA` (fictício, para o pitch).
- `supabase/functions/explicar/index.ts`: Edge Function → Gemini (`GEMINI_API_KEY` em segredo; `GEMINI_MODEL` opcional; JSON com schema).
- `docs/`: 6 documentos do planejamento + `pitch.md`.
Estado (02/12/2026, fim do dia):
- Função `explicar` v5 publicada (Supabase aubxvojtwumithlghqwb, sem verify_jwt). Modos: parte=base (síntese + 10 perguntas), parte=juridico (enquadramento + normas + termos), pergunta=livre (resposta + trecho + base legal). Modelos: gemini-3.5-flash-lite → gemini-3.5-flash.
- Página: mesa "autos + ficha" com abas (Visão geral, Perguntas, Fundamentos legais, Termos), chamadas em paralelo (~20 s), pergunta livre (~6 s), "Ver no texto" com marca-texto.
- Fatos só do texto (trecho conferido); conhecimento jurídico com selo "explicação geral".
- Leis: `leis.json` (CF+ADCT, Lei 9.868, Lei 9.882; Planalto, sem revogados; extraído em 02/12/2026 por `ferramentas/extrai_leis.py`). Funções na página: `referencias()` (acha lei/art/inciso/§/alínea pela citação mais próxima), `trechoOficial()`, `blocoOficial()`, `normasParaIA()`. Função v6 recebe `normas` (textos oficiais) e `estilo` (tecnico|simples). Botão 'Tentar de novo' refaz só a parte que falhou (503 do Google).
- Falta: repositório no GitHub + Pages; versão 2 (link/PDF, busca do processo na web).

## JurIA (02/12/2026, tarde)
- Nome: **JurIA — Entenda a Decisão**. Página usa a função `juria` (a `explicar` antiga continua no ar para o site publicado antes desta versão).
- `juria`: 12 perguntas com `fonte` (documento|lei|interpretacao|nao_informado), `documento` (tipo/órgão/autoridade/natureza pedido×decisão), `caminho` (Fato → Atuação do órgão → Fundamento legal → Pedido → Decisão → Próximos passos), `precisa_entender`, modos simples|detalhado|investigacao, e **RAG**: embedding da fundamentação/pergunta → `buscar_leis` (híbrida vetor+palavras) → trechos oficiais no prompt; devolve `consultadas`.
- Base RAG: tabela `public.leis_trechos` (RLS, só service_role) + função SQL `buscar_leis`; preenchida pela função `indexar-leis` (lê leis.json publicado; rodadas de 250; para quando completa). Embedding: gemini-embedding-001 (768 dim).
- leis.json agora tem CPP (851 artigos). CPP só entra na base RAG depois do push (o indexador lê o site publicado).
- Identificação do caso: feita pela IA (parte juridico, campo `identificacao`); `regras()` só confere em silêncio (função `divergencia`, aviso "⚠ Confira").
- Painel do caso: cartões (documento, quem produziu, medidas com status, base legal, próximo passo); detalhes em <details>.
- Página: PDF via pdf.js (CDN jsdelivr 4.10.38) com marcas [Página N] → respostas mostram "pág. N"; quadro de fontes; exemplo fictício de busca e apreensão (PF) deferida em parte.
- Sem exemplo fictício: "Analisar uma decisão real (ADI 8.050)" carrega `exemplos/adi-8050-mc.txt` (decisão pública do STF, extraída do PDF do portal; só o código de autenticação foi removido) e roda a IA de verdade.
- Sem painel "Autos": documento original abre em janela lateral (#gaveta) ao clicar "Ver no texto"/"Ver documento original".
- Avisos: limites da ferramenta (sob a caixa), `rag_status` da função ("indisponivel" → aviso nos Fundamentos), norma sem texto oficial na base → aviso.
- Conferência de trecho: trechos com "..." são divididos (`segmentos()`); cada parte precisa existir.
