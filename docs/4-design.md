# 4. Design (revisado para público jurídico, 02/12/2026)

**Vale para o produto inteiro:** portal e ferramenta usam o mesmo tema creme com azul-marinho e o mesmo menu.

**Ideia central:** uma mesa de trabalho. Na esquerda ficam os **autos** (o texto colado). Na direita fica a **ficha da decisão**: síntese, identificação do caso, perguntas-chave e termos jurídicos. Cada resposta tem o botão **"Ver no texto"**, que marca o trecho nos autos com marca-texto amarelo. O advogado confere a fonte com um clique.

- **Cores:**
  - tinta `#14213d` e `#22345c`;
  - ouro-velho `#a8823a`, só em citações, numeração e foco (texto em `#7a5c14`);
  - papel frio `#f3f5f8`, folha branca;
  - marca-texto `#ffe98a`, só para destacar trecho;
  - verde `#1e7d43` (conferido) e vermelho `#b3261e` (alerta).
- **Tema:** claro fixo, creme (`#f6f0e4`, folhas `#fffcf6`) com azul-marinho (`#14213d`) e filete dourado; sem modo escuro automático (pedido do Kelvin, 02/12/2026).
- **Tipografia:**
  - serifa de texto do próprio sistema (Iowan, Charter, Sitka, Cambria e Georgia) para autos, títulos e respostas, em 17px com entrelinha de 1,65;
  - fonte do sistema para botões e rótulos;
  - nenhuma fonte baixada da internet (melhor para a LGPD e para a velocidade).
- **Estrutura:**
  - identificação do caso em tabela de definição, como uma ficha de autuação;
  - perguntas numeradas, porque são uma sequência de leitura;
  - citações em itálico com filete dourado.
- **Evitado:** cartões todos iguais, rótulos em CAIXA ALTA, setas decorativas e animações gratuitas.
- **Impressão:** "Imprimir ficha" gera só a ficha, sem cabeçalho nem botões.
- **Acessibilidade:**
  - foco visível;
  - `aria-live` nas respostas;
  - estado de cada resposta em texto (✔, ⚠ ou "não consta"), não só em cor;
  - tudo funciona pelo teclado.
