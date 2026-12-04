const somenteDigitos = (valor) => String(valor || '').replace(/\D/g, '');
const texto = (valor, limite = 255) => String(valor || '').trim().slice(0, limite);
const exigir = (valor, campo, limite) => {
  const resultado = texto(valor, limite);
  if (!resultado) throw new Error(`O campo ${campo} é obrigatório.`);
  return resultado;
};

function emailValido(valor) {
  const email = exigir(valor, 'e-mail', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Informe um e-mail válido.');
  return email;
}

function endereco(dados = {}) {
  const cep = somenteDigitos(dados.cep);
  if (cep.length !== 8) throw new Error('Informe um CEP com 8 dígitos.');
  return { cep, logradouro: exigir(dados.logradouro, 'logradouro', 150), numero: exigir(dados.numero, 'número', 20), complemento: texto(dados.complemento, 100) || null, bairro: exigir(dados.bairro, 'bairro', 100), cidade: exigir(dados.cidade, 'cidade', 100), estado: exigir(dados.estado || dados.uf, 'estado', 2).toUpperCase() };
}

export function normalizarCadastroCandidato(payload = {}) {
  const senha = exigir(payload.senha, 'senha', 72);
  const confirmacao = exigir(payload.confirmarSenha ?? payload.confirmacaoSenha, 'confirmação de senha', 72);
  if (senha.length < 8) throw new Error('A senha deve possuir pelo menos 8 caracteres.');
  if (senha !== confirmacao) throw new Error('A confirmação de senha não confere.');
  if ((payload.aceitouTermos ?? payload.termosAceitos) !== true) throw new Error('O aceite dos termos é obrigatório.');
  const cpf = somenteDigitos(payload.cpf);
  if (cpf.length !== 11) throw new Error('Informe um CPF com 11 dígitos.');
  return { email: emailValido(payload.email), senha, metadados: { perfil_usuario: 'Candidato', nome: exigir(payload.nome ?? payload.nomeCompleto, 'nome', 150), cpf, telefone: somenteDigitos(payload.telefone), aceitou_termos: true, endereco: endereco(payload.endereco || payload) } };
}

export function normalizarPerfilCandidato(payload = {}, emailAutenticado = '') {
  if (payload.email && emailAutenticado && emailValido(payload.email) !== emailAutenticado.toLowerCase()) throw new Error('O e-mail informado deve ser o mesmo da conta autenticada.');
  const cpf = somenteDigitos(payload.cpf);
  if (cpf.length !== 11) throw new Error('Informe um CPF com 11 dígitos.');
  return { nome: exigir(payload.nome, 'nome', 150), cpf, rg: texto(payload.rg, 20) || null, data_nascimento: texto(payload.dataNascimento, 10) || null, genero: texto(payload.genero, 30) || null, estado_civil: texto(payload.estadoCivil, 30) || null, linkedin: texto(payload.linkedin, 255) || null, url_portfolio: texto(payload.portfolio, 255) || null, celular: somenteDigitos(payload.celular), telefone: somenteDigitos(payload.telefone) || null, endereco: endereco(payload.endereco) };
}
