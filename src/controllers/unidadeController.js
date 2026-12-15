import UnidadeModel from "../models/unidadeModel.js";

function soDigitos(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function cnpjValido(cnpj) {
  const c = soDigitos(cnpj);
  if (c.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(c)) return false;

  const calc = (base, pesos) => {
    const soma = base.split("").reduce((acc, d, i) => acc + Number(d) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const d1 = calc(c.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(c.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

  return c === c.slice(0, 12) + String(d1) + String(d2);
}

function normalizarTipo(tipo) {
  const t = String(tipo || "Filial").trim();
  if (/^matriz$/i.test(t)) return "Matriz";
  return "Filial";
}

function responderErroServidor(res, mensagemPadrao, err) {
  if (err?.code === "23505") {
    return res.status(409).json({
      mensagem: "Já existe um registo com estes dados.",
      erro: "Já existe um registo com estes dados.",
      detalhe: err.message,
      codigo: err.code
    });
  }

  if (err?.code === "22P02") {
    return res.status(400).json({
      mensagem: "Formato de dados inválido enviado ao servidor.",
      erro: "Formato de dados inválido enviado ao servidor.",
      detalhe: err.message,
      codigo: err.code
    });
  }

  const detalhe =
    err?.message ||
    err?.error_description ||
    err?.details ||
    (typeof err === "string" ? err : null) ||
    "Erro inesperado no servidor.";

  return res.status(500).json({
    mensagem: mensagemPadrao,
    erro: mensagemPadrao,
    detalhe,
    codigo: err?.code || null
  });
}

async function resolverContextoEmpresa(req, exigirPerfilEmpresa = false) {
  const idUsuario = req.usuario?.id || req.user?.id || req.usuario?.id_usuario || req.user?.id_usuario;
  if (!idUsuario) {
    return { erroStatus: 401, mensagem: "Sessão não encontrada. Inicie sessão novamente." };
  }

  const perfilDb = await UnidadeModel.buscarPerfilUsuario(idUsuario);
  if (perfilDb && perfilDb.ativo === false) {
    return { erroStatus: 403, mensagem: "Utilizador inativo. Contacte o suporte." };
  }

  const empresa = await UnidadeModel.buscarEmpresaPorUsuario(idUsuario);
  const perfilLower = String(perfilDb?.perfil_usuario || "").trim().toLowerCase();

  if (exigirPerfilEmpresa && perfilLower && perfilLower !== "empresa") {
    return {
      erroStatus: 403,
      mensagem: "Apenas utilizadores do perfil empresa podem gerir unidades."
    };
  }

  if (!empresa?.id_empresa) {
    return { erroStatus: 400, mensagem: "Empresa não identificada para o utilizador autenticado." };
  }

  return { idUsuario, idEmpresa: empresa.id_empresa, empresa };
}

function validarDadosUnidade(body = {}) {
  const { nome_fantasia, cnpj, tipo_estabelecimento, endereco = {} } = body || {};
  const nome = String(nome_fantasia || "").trim();
  const cnpjLimpo = soDigitos(cnpj);
  const tipo = normalizarTipo(tipo_estabelecimento);

  if (nome.length < 2) {
    return { erro: "Informe o nome fantasia da unidade." };
  }
  if (!cnpjValido(cnpjLimpo)) {
    return { erro: "CNPJ inválido. Confira os 14 dígitos." };
  }
  if (
    !soDigitos(endereco.cep) ||
    soDigitos(endereco.cep).length !== 8 ||
    !String(endereco.logradouro || "").trim() ||
    !String(endereco.numero || "").trim() ||
    !String(endereco.bairro || "").trim() ||
    !String(endereco.cidade || "").trim() ||
    !String(endereco.estado || "").trim()
  ) {
    return {
      erro: "Preencha CEP (8 dígitos), logradouro, número, bairro, cidade e estado."
    };
  }

  return {
    dados: {
      nome_fantasia: nome,
      cnpj: cnpjLimpo,
      tipo_estabelecimento: tipo,
      endereco: {
        cep: soDigitos(endereco.cep),
        logradouro: String(endereco.logradouro).trim(),
        numero: String(endereco.numero).trim(),
        complemento: endereco.complemento ? String(endereco.complemento).trim() : null,
        bairro: String(endereco.bairro).trim(),
        cidade: String(endereco.cidade).trim(),
        estado: String(endereco.estado).trim().toUpperCase()
      }
    }
  };
}

async function adicionarUnidade(req, res) {
  try {
    const ctx = await resolverContextoEmpresa(req, true);
    if (ctx.erroStatus) {
      return res.status(ctx.erroStatus).json({ mensagem: ctx.mensagem, erro: ctx.mensagem });
    }

    const validacao = validarDadosUnidade(req.body);
    if (validacao.erro) {
      return res.status(400).json({ mensagem: validacao.erro, erro: validacao.erro });
    }

    const { nome_fantasia, cnpj, tipo_estabelecimento, endereco } = validacao.dados;

    const existente = await UnidadeModel.buscarPorCnpj(cnpj);
    if (existente) {
      return res.status(409).json({
        mensagem: "Já existe uma unidade registada com este CNPJ.",
        erro: "Já existe uma unidade registada com este CNPJ."
      });
    }

    const unidadeCriada = await UnidadeModel.criarFilialComEndereco(
      {
        nome_fantasia,
        cnpj,
        tipo_estabelecimento,
        endereco
      },
      ctx.idEmpresa
    );

    return res.status(201).json({
      mensagem: `${tipo_estabelecimento} registada com sucesso.`,
      unidade: unidadeCriada
    });
  } catch (err) {
    console.error("adicionarUnidade:", err);
    return responderErroServidor(res, "Erro interno ao cadastrar a unidade.", err);
  }
}

async function listarUnidades(req, res) {
  try {
    const ctx = await resolverContextoEmpresa(req, false);
    if (ctx.erroStatus) {
      return res.status(ctx.erroStatus).json({ mensagem: ctx.mensagem, erro: ctx.mensagem });
    }

    const unidades = await UnidadeModel.listarUnidadesDaEmpresa(ctx.idEmpresa);
    return res.json({ unidades });
  } catch (err) {
    console.error("listarUnidades:", err);
    return responderErroServidor(res, "Erro interno ao listar as unidades.", err);
  }
}

async function editarUnidade(req, res) {
  try {
    const ctx = await resolverContextoEmpresa(req, true);
    if (ctx.erroStatus) {
      return res.status(ctx.erroStatus).json({ mensagem: ctx.mensagem, erro: ctx.mensagem });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "Identificador da unidade inválido.",
        erro: "Identificador da unidade inválido."
      });
    }

    const validacao = validarDadosUnidade(req.body);
    if (validacao.erro) {
      return res.status(400).json({ mensagem: validacao.erro, erro: validacao.erro });
    }

    const { nome_fantasia, cnpj, endereco } = validacao.dados;

    const atual = await UnidadeModel.buscarUnidadeDaEmpresaPorId(id, ctx.idEmpresa);
    if (!atual) {
      return res.status(404).json({
        mensagem: "Unidade não encontrada.",
        erro: "Unidade não encontrada."
      });
    }

    const duplicado = await UnidadeModel.buscarPorCnpj(cnpj, id);
    if (duplicado) {
      return res.status(409).json({
        mensagem: "Já existe uma unidade registada com este CNPJ.",
        erro: "Já existe uma unidade registada com este CNPJ."
      });
    }

    const unidade = await UnidadeModel.editarFilialComEndereco(
      id,
      { nome_fantasia, cnpj, endereco },
      ctx.idEmpresa
    );

    return res.json({ mensagem: "Filial atualizada com sucesso.", unidade });
  } catch (err) {
    console.error("editarUnidade:", err);
    return responderErroServidor(res, "Erro interno ao atualizar a unidade.", err);
  }
}

async function excluirUnidade(req, res) {
  try {
    const ctx = await resolverContextoEmpresa(req, true);
    if (ctx.erroStatus) {
      return res.status(ctx.erroStatus).json({ mensagem: ctx.mensagem, erro: ctx.mensagem });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        mensagem: "Identificador da unidade inválido.",
        erro: "Identificador da unidade inválido."
      });
    }

    const unidade = await UnidadeModel.buscarUnidadeDaEmpresaPorId(id, ctx.idEmpresa);
    if (!unidade) {
      return res.status(404).json({
        mensagem: "Unidade não encontrada.",
        erro: "Unidade não encontrada."
      });
    }
    if (unidade.tipo_estabelecimento === "Matriz") {
      return res.status(409).json({
        mensagem: "A matriz não pode ser excluída.",
        erro: "A matriz não pode ser excluída."
      });
    }

    await UnidadeModel.removerFilialComEndereco(id, ctx.idEmpresa);
    return res.json({ mensagem: "Filial excluída com sucesso." });
  } catch (err) {
    console.error("excluirUnidade:", err);
    if (err?.code === "23503") {
      return res.status(409).json({
        mensagem: "Não é possível excluir: existem vagas vinculadas a esta filial.",
        erro: "Não é possível excluir: existem vagas vinculadas a esta filial."
      });
    }
    return responderErroServidor(res, "Erro interno ao excluir a unidade.", err);
  }
}

export { adicionarUnidade, listarUnidades, editarUnidade, excluirUnidade };