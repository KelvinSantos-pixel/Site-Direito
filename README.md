# Supremo Hoje

Projeto acadêmico independente, sem vínculo institucional com o Supremo Tribunal Federal. Explica o STF em linguagem simples: ministros, processos, decisões, notícias, indicações, glossário e votação. Inclui a ferramenta **Entenda a decisão (Júri Acadêmico)**: cola-se uma decisão e a IA explica, mostrando o trecho de onde saiu cada resposta.

## Como usar
- Abra `index.html` no navegador. `index.html` é o portal (conteúdo dentro do próprio arquivo) e `entenda.html` é a ferramenta. Para testar a ferramenta, sirva a pasta (`python -m http.server 8766`).
- **Editar:** abra o arquivo no seu computador e clique em "Administrar". Depois, em "Baixar site atualizado (.html)", salve por cima do `index.html` e envie ao GitHub.
- **Versão pública (GitHub Pages):** os visitantes não veem o botão Administrar nem os rascunhos. A votação funciona nas consultas ligadas a um banco de votos.

## Fontes e imagens
As notícias foram escritas com palavras próprias e trazem o link das fontes. As fotos vêm do Wikimedia Commons, com autor e licença indicados na página de cada perfil. Confira sempre as fontes oficiais em https://portal.stf.jus.br/.

## Ligar a IA (passos do dono do projeto)
1. Crie uma chave em https://aistudio.google.com/ (API keys). **Não ative faturamento**: assim, no nível grátis, o pior caso é atingir o limite de uso.
2. No Supabase do projeto, em Edge Functions → Secrets, crie `GEMINI_API_KEY` com a chave. Opcionalmente, crie `GEMINI_MODEL`. Sem ele, a função tenta `gemini-3.5-flash` e depois `gemini-3.5-flash-lite`.
3. Publique a função `juria` **sem verificação de JWT**. A página manda a chave publicável, que não é um JWT. A proteção fica por conta da lista de origens (CORS) e dos limites de tamanho.
4. Em `entenda.html`, preencha `CONFIG.api` com `https://<projeto>.supabase.co/functions/v1/juria` e `CONFIG.apikey` com a chave **publicável** do Supabase. **Nunca** coloque a chave do Gemini aí.

## Texto oficial das leis
`leis.json` traz a Constituição (com o ADCT), o CPP, a Lei 9.868/1999 e a Lei 9.882/1999, extraídas do Planalto sem os trechos riscados (revogados). A página mostra o texto oficial de cada artigo citado, com link para o Planalto, e envia esses textos à IA para que a explicação siga o texto da lei.
Para atualizar:
1. Baixe de novo as páginas do Planalto.
2. Rode `python ferramentas/extrai_leis.py <pasta-com-os-htm> leis.json`.

## Limites conhecidos
- A IA pode errar. Por isso, cada resposta tem o trecho conferido automaticamente.
- No nível grátis do Gemini, o Google pode usar o conteúdo enviado para melhorar os produtos dele. Não cole dados pessoais.
- Envio de PDF desativado (botão escondido em `entenda.html`); não lê link.
