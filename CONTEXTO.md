# CONTEXTO — Entenda a Decisão

Ferramenta separada do STF em Foco: cola-se a decisão do STF → respostas simples com trecho conferido.
- `index.html`: página única. `CONFIG` (api/apikey) vazio = só regras + exemplo. Funções: `regras()` (sem IA), `confere()` (trecho existe no texto), `mostrar()`, `EXEMPLO`/`EXEMPLO_IA` (fictício, para o pitch).
- `supabase/functions/explicar/index.ts`: Edge Function → Gemini (`GEMINI_API_KEY` em segredo; `GEMINI_MODEL` opcional; JSON com schema).
- `docs/`: 6 documentos do planejamento + `pitch.md`.
Estado (02/12/2026): função `explicar` publicada no Supabase da votação (aubxvojtwumithlghqwb, sem verify_jwt; GEMINI_API_KEY salvo pelo Kelvin). Modelos: gemini-3.5-flash → gemini-3.5-flash-lite (2.5 foi descontinuado para contas novas; 503 = sobrecarga, cai para o próximo). Página ligada (CONFIG), testada com IA real: 8/10 trechos conferidos. Visual 'mesa de trabalho' (autos + ficha, marca-texto). Sem repositório no GitHub ainda.
