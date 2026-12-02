# 2. Técnico

| Parte | Escolha | Custo |
|---|---|---|
| Página | Um `index.html` estático (HTML, CSS e JS puros), no GitHub Pages | grátis |
| IA | API do Gemini (Google AI Studio), modelo configurável (`GEMINI_MODEL`) | nível grátis, **sem faturamento ativado** |
| Servidor intermediário | Supabase Edge Function `explicar`, no projeto que já existe da votação | plano grátis |
| Regras sem IA | Expressões regulares no navegador: classe e número, relator, partes, artigos citados | grátis |
| Pagamento | nenhum | — |

**Por que um servidor intermediário:** a chave do Gemini não pode ficar na página pública, porque qualquer pessoa poderia copiá-la. Ela fica guardada como segredo no Supabase (`GEMINI_API_KEY`), e a página só fala com a função.

**Limites da função:**
- aceita até 120 mil caracteres;
- tempo máximo de 60 segundos;
- só responde a pedidos vindos dos endereços do site;
- quando o Gemini avisa que o limite foi atingido (erro 429), a página mostra "limite do serviço gratuito atingido, tente mais tarde".

**Sem a função configurada:** a página continua útil. Ela mostra as respostas das regras sem IA e um exemplo pronto, que serve para o pitch.
