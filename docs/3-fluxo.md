# 3. Fluxo

1. **Abrir a página.** Aparecem a caixa "Cole aqui a decisão do STF", um contador de caracteres e os botões **Entender a decisão** e **Ver exemplo**.
2. **Colar o texto.**
   - Menos de 300 caracteres: aviso "Cole o texto completo da decisão".
   - Mais de 120 mil: aviso para colar só a parte principal (ementa, relatório e dispositivo).
3. **Clicar em Entender a decisão.**
   - Na hora, aparece **"Achado no texto (sem IA)"**: processo, relator, partes e artigos citados, cada um com o seu trecho.
   - Ao mesmo tempo, a página envia o texto para a função `explicar`, mostrando "Lendo a decisão…".
4. **A resposta da IA chega** com as 11 perguntas, cada uma com resposta e trecho.
   - A página procura o trecho no texto colado. Se achar, marca **✔ trecho conferido**. Se não achar, marca **⚠ não encontrado no texto: confira**.
   - Quando a pergunta não tem resposta na decisão, aparece "Não consta neste texto".
5. **Escolher a pergunta.** Uma fileira de botões no topo ("Quem entrou?", "Por quê?" e as outras) leva direto à resposta e a abre.
6. **Erros:**
   - sem internet ou a função fora do ar: "Não foi possível falar com a IA agora", e o que veio das regras continua na tela;
   - limite do Gemini (429): "Limite do serviço gratuito atingido; tente mais tarde";
   - resposta da IA mal formatada: "A IA respondeu fora do formato; tente de novo".
7. **Copiar.** O botão "Copiar respostas" copia o resumo em texto simples.
