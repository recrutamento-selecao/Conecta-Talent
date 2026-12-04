import { criarCampo } from '../components/campos.js';

export function criarGrade(campos = [], valores = {}) {
  const grade = document.createElement('div');
  grade.className = 'form-grid';
  for (const configuracao of campos) {
    grade.appendChild(criarCampo({ ...configuracao, value: valores[configuracao.name] ?? configuracao.value ?? '' }));
  }
  return grade;
}

export function criarListaRepetivel({ titulo = 'Itens', criarItem, itens = [] } = {}) {
  const container = document.createElement('section');
  const cabecalho = document.createElement('div');
  const heading = document.createElement('h3');
  heading.textContent = titulo;
  const lista = document.createElement('div');
  lista.className = 'lista-repetivel';
  const adicionar = document.createElement('button');
  adicionar.type = 'button';
  adicionar.textContent = 'Adicionar';
  const inserir = (valor = {}) => lista.appendChild(criarItem ? criarItem(valor) : criarCampo(valor));
  adicionar.addEventListener('click', () => inserir());
  cabecalho.append(heading, adicionar);
  itens.forEach(inserir);
  container.append(cabecalho, lista);
  return container;
}

export { criarCampo };
