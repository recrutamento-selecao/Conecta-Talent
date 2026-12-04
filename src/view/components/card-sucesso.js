export function criarCardSucesso({ titulo = 'Operação concluída', mensagem = '', acao } = {}) {
  const card = document.createElement('section');
  card.className = 'card-sucesso';
  const heading = document.createElement('h2');
  heading.textContent = titulo;
  const texto = document.createElement('p');
  texto.textContent = mensagem;
  card.append(heading, texto);
  if (acao?.texto) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = acao.texto;
    botao.addEventListener('click', acao.onClick || (() => {}));
    card.appendChild(botao);
  }
  return card;
}
