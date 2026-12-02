# CONTEXTO — Entenda a Decisão

Ferramenta separada do STF em Foco: cola-se a decisão do STF → respostas simples com trecho conferido.
- `index.html`: página única. `CONFIG` (api/apikey) vazio = só regras + exemplo. Funções: `regras()` (sem IA), `confere()` (trecho existe no texto), `mostrar()`, `EXEMPLO`/`EXEMPLO_IA` (fictício, para o pitch).
- `supabase/functions/explicar/index.ts`: Edge Function → Gemini (`GEMINI_API_KEY` em segredo; `GEMINI_MODEL` opcional; JSON com schema).
- `docs/`: 6 documentos do planejamento + `pitch.md`.
Estado (02/12/2026): página testada com o exemplo; função escrita, ainda não publicada (falta a chave do Kelvin); sem repositório no GitHub.
