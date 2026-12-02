# 6. Plano (cada etapa testada antes da próxima)

| # | Etapa | Quem | Teste |
|---|---|---|---|
| 1 | Página com regras sem IA e exemplo pronto | Claude | Colar o exemplo e conferir processo, relator, partes e artigos com o trecho |
| 2 | Função `explicar` (código) | Claude | Revisão do código e teste local da validação de entrada |
| 3 | Criar a chave no Google AI Studio, **sem ativar faturamento** | **Kelvin** | A chave aparece no AI Studio |
| 4 | Guardar a chave como segredo no Supabase e publicar a função | **Kelvin** (segredo); Claude publica a função depois do "sim" | Chamada de teste devolve JSON |
| 5 | Ligar a página à função | Claude | Uma decisão real devolve as 11 respostas com os trechos conferidos |
| 6 | Repositório novo no GitHub e GitHub Pages | Kelvin cria o repositório; Claude envia depois do "sim" | O site abre no endereço público |
| 7 | 17 verificações antes de publicar (skill planejar-e-publicar) | Claude | Tabela ok / falta / não se aplica |
| 8 | Pitch de 3 minutos (9 slides de cerca de 20 segundos) | Claude | Leitura cronometrada |

**Versão 2 (depois):**
- colar o link do portal do STF, e a função busca o texto;
- ler PDF;
- busca com o Gemini;
- histórico de decisões explicadas.
