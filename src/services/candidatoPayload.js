const estadosBrasileiros = {
  acre: 'AC',
  alagoas: 'AL',
  amapa: 'AP',
  amazonas: 'AM',
  bahia: 'BA',
  ceara: 'CE',
  'distrito federal': 'DF',
  'espirito santo': 'ES',
  goias: 'GO',
  maranhao: 'MA',
  'mato grosso': 'MT',
  'mato grosso do sul': 'MS',
  'minas gerais': 'MG',
  para: 'PA',
  paraiba: 'PB',
  parana: 'PR',
  pernambuco: 'PE',
  piaui: 'PI',
  'rio de janeiro': 'RJ',
  'rio grande do norte': 'RN',
  'rio grande do sul': 'RS',
  rondonia: 'RO',
  roraima: 'RR',
  'santa catarina': 'SC',
  'sao paulo': 'SP',
  sergipe: 'SE',
  tocantins: 'TO'
};

function texto(valor, limite) {
  const normalizado = typeof valor === 'string' ? valor.trim() : '';
  return normalizado.slice(0, limite);
}

function somenteDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

function exigir(valor, campo, limite) {
  const normalizado = texto(valor, limite);
  if (!normalizado) throw new Error(`O campo ${campo} e obrigatorio.`);
  return normalizado;
}

function formatarCpf(valor) {
  const digitos = somenteDigitos(valor);
  if (digitos.length !== 11) throw new Error('Informe um CPF com 11 digitos.');
  return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function formatarCep(valor) {
  const digitos = somenteDigitos(valor);
  if (digitos.length !== 8) throw new Error('Informe um CEP com 8 digitos.');
  return digitos.replace(/(\d{5})(\d{3})/, '$1-$2');
}

function validarTelefone(valor, obrigatorio = false) {
  let digitos = somenteDigitos(valor);
  if (!digitos && !obrigatorio) return null;
  if (digitos.startsWith('55') && [12, 13].includes(digitos.length)) {
    digitos = digitos.slice(2);
  }
  if (![10, 11].includes(digitos.length)) {
    throw new Error('Informe um telefone com DDD e 10 ou 11 digitos.');
  }
  return digitos;
}

function validarData(valor) {
  const data = exigir(valor, 'data de nascimento', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T00:00:00Z`))) {
    throw new Error('Informe uma data de nascimento valida.');
  }
  if (new Date(`${data}T00:00:00Z`) >= new Date()) {
    throw new Error('A data de nascimento deve estar no passado.');
  }
  return data;
}

function validarEmail(valor) {
  const email = exigir(valor, 'e-mail', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Informe um e-mail valido.');
  }
  return email;
}

function normalizarEstado(valor) {
  const estado = exigir(valor, 'estado', 30);
  if (/^[a-zA-Z]{2}$/.test(estado)) return estado.toUpperCase();

  const nomeSemAcentos = estado
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const sigla = estadosBrasileiros[nomeSemAcentos];
  if (!sigla) throw new Error('Informe um estado brasileiro valido.');
  return sigla;
}

function normalizarEndereco(endereco = {}) {
  return {
    cep: formatarCep(endereco.cep),
    logradouro: exigir(endereco.logradouro, 'logradouro', 150),
    numero: exigir(endereco.numero, 'numero', 10),
    complemento: texto(endereco.complemento, 100) || null,
    bairro: exigir(endereco.bairro, 'bairro', 100),
    cidade: exigir(endereco.cidade, 'cidade', 100),
    estado: normalizarEstado(endereco.estado)
  };
}

export function normalizarCadastroCandidato(payload = {}) {
  const endereco = payload.endereco || payload;
  const senha = exigir(payload.senha, 'senha', 72);
  const confirmacaoSenha = exigir(
    payload.confirmarSenha ?? payload.confirmacaoSenha,
    'confirmacao de senha',
    72
  );

  if (senha.length < 8) throw new Error('A senha deve possuir pelo menos 8 caracteres.');
  if (senha !== confirmacaoSenha) throw new Error('A confirmacao de senha nao confere.');

  const aceitouTermos = payload.aceitouTermos ?? payload.aceitou_termos ?? payload.termosAceitos;
  if (aceitouTermos !== true) throw new Error('O aceite dos termos e obrigatorio.');

  return {
    email: validarEmail(payload.email),
    senha,
    metadados: {
      perfil_usuario: 'Candidato',
      nome: exigir(payload.nome ?? payload.nomeCompleto, 'nome completo', 150),
      cpf: formatarCpf(payload.cpf),
      telefone: validarTelefone(payload.telefone, true),
      aceitou_termos: true,
      endereco: normalizarEndereco(endereco)
    }
  };
}

export function normalizarPerfilCandidato(payload = {}, emailAutenticado = '') {
  const endereco = payload.endereco || {};
  const email = texto(payload.email, 254).toLowerCase();

  if (email && emailAutenticado && email !== emailAutenticado.toLowerCase()) {
    throw new Error('O e-mail informado deve ser o mesmo da conta autenticada.');
  }

  return {
    nome: exigir(payload.nome, 'nome', 150),
    cpf: formatarCpf(payload.cpf),
    rg: texto(payload.rg, 20) || null,
    data_nascimento: validarData(payload.dataNascimento),
    genero: texto(payload.genero, 30) || null,
    estado_civil: texto(payload.estadoCivil, 30) || null,
    linkedin: texto(payload.linkedin, 255) || null,
    url_portfolio: texto(payload.portfolio, 255) || null,
    celular: validarTelefone(payload.celular, true),
    telefone: validarTelefone(payload.telefone),
    endereco: normalizarEndereco(endereco)
  };
}
