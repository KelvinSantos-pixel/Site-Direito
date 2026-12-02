# Entenda a Decisão (nome de trabalho)

Cole o texto de uma decisão do STF e receba respostas simples a perguntas-chave: quem entrou, contra quem, por quê, o que foi decidido. Cada resposta vem com o trecho da decisão de onde saiu, e a página confere se esse trecho existe no texto colado.

Projeto acadêmico independente, sem vínculo com o STF. Os documentos de planejamento estão em [`docs/`](docs/).

## Partes
- `index.html`: a página (estática). Sem a IA ligada, ela mostra as regras sem IA e o exemplo pronto.
- `supabase/functions/explicar/index.ts`: a função que chama o Gemini, com a chave guardada como segredo.

## Ligar a IA (passos do dono do projeto)
1. Crie uma chave em https://aistudio.google.com/ (API keys). **Não ative faturamento**: assim, no nível grátis, o pior caso é atingir o limite de uso.
2. No Supabase do projeto, em Edge Functions → Secrets, crie `GEMINI_API_KEY` com a chave. Opcionalmente, crie `GEMINI_MODEL`. Sem ele, a função tenta `gemini-3.5-flash` e depois `gemini-3.5-flash-lite`.
3. Publique a função `explicar` **sem verificação de JWT**. A página manda a chave publicável, que não é um JWT. A proteção fica por conta da lista de origens (CORS) e dos limites de tamanho.
4. Em `index.html`, preencha `CONFIG.api` com `https://<projeto>.supabase.co/functions/v1/explicar` e `CONFIG.apikey` com a chave **publicável** do Supabase. **Nunca** coloque a chave do Gemini aí.

## Texto oficial das leis
`leis.json` traz a Constituição (com o ADCT), a Lei 9.868/1999 e a Lei 9.882/1999, extraídas do Planalto sem os trechos riscados (revogados). A página mostra o texto oficial de cada artigo citado, com link para o Planalto, e envia esses textos à IA para que a explicação siga o texto da lei.
Para atualizar:
1. Baixe de novo as páginas do Planalto.
2. Rode `python ferramentas/extrai_leis.py <pasta-com-os-htm> leis.json`.

## Limites conhecidos
- A IA pode errar. Por isso, cada resposta tem o trecho conferido automaticamente.
- No nível grátis do Gemini, o Google pode usar o conteúdo enviado para melhorar os produtos dele. Não cole dados pessoais.
- Ainda não lê PDF nem link (fica para a versão 2).
