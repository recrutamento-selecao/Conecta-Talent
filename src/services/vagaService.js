import VagaModel from "../models/vagaModel.js";

const MODALIDADES_VALIDAS = new Set([
  "Presencial",
  "Hibrido",
  "Remoto",
  "Trabalho externo"
]);

const ETAPAS_PADRAO = [
  "Inscrição",
  "Triagem",
  "Teste",
  "Entrevista",
  "Contratação"
];

function normalizarModalidade(valor) {
  const limpo = String(valor || "").trim();
  const semAcento = limpo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (MODALIDADES_VALIDAS.has(semAcento)) {
    return semAcento;
  }

  if (/hibrid/i.test(semAcento)) return "Hibrido";
  if (/remot/i.test(semAcento)) return "Remoto";
  if (/extern/i.test(semAcento)) return "Trabalho externo";
  return "Presencial";
}

function formatarListaTexto(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return "";
  return lista
    .map(item => String(item).trim())
    .filter(Boolean)
    .map(item => `- ${item}`)
    .join("\n");
}

function montarTextoRequisitos(requisitos = {}) {
  const partes = [];

  const resp = formatarListaTexto(requisitos.responsabilidades);
  if (resp) partes.push(`Responsabilidades:\n${resp}`);

  const obri = formatarListaTexto(requisitos.obrigatorios);
  if (obri) partes.push(`Requisitos obrigatórios:\n${obri}`);

  const dif = formatarListaTexto(requisitos.diferenciais);
  if (dif) partes.push(`Diferenciais:\n${dif}`);

  return partes.join("\n\n").trim() || "A definir conforme processo seletivo.";
}

function formatarDataISO(data) {
  if (data && /^\d{4}-\d{2}-\d{2}$/.test(String(data).trim())) {
    return String(data).trim();
  }
  const base = data ? new Date(data) : new Date();
  const alvo = Number.isNaN(base.getTime()) ? new Date() : base;
  return alvo.toISOString().slice(0, 10);
}

function adicionarDiasDataISO(dataISO, dias) {
  const base = new Date(`${dataISO}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

function normalizarEtapasPayload(etapas) {
  const origem =
    Array.isArray(etapas) && etapas.length > 0 ? etapas : ETAPAS_PADRAO;

  const normalizadas = [];
  origem.forEach((item) => {
    const nome =
      typeof item === "string"
        ? item.trim()
        : String(item?.nome || item?.nome_etapa || "").trim();

    if (!nome) return;

    normalizadas.push({
      nome_etapa: nome.slice(0, 100),
      ordem_etapa: normalizadas.length + 1
    });
  });

  return normalizadas.length > 0
    ? normalizadas
    : ETAPAS_PADRAO.map((nome_etapa, idx) => ({
        nome_etapa,
        ordem_etapa: idx + 1
      }));
}

class VagaService {
  static async criar(idUsuarioRecrutador, payload, recrutadorPreCarregado = null) {
    const recrutador =
      recrutadorPreCarregado || (await VagaModel.buscarRecrutadorPorUsuario(idUsuarioRecrutador));

    if (!recrutador || !recrutador.id_recrutador) {
      throw new Error(
        "Perfil de recrutador não encontrado para o usuário autenticado."
      );
    }

    const idUnidadeSolicitada =
      payload.id_unidade !== undefined && payload.id_unidade !== null && payload.id_unidade !== ""
        ? Number(payload.id_unidade)
        : null;

    const unidade = await VagaModel.buscarUnidadeDaEmpresa(
      recrutador.id_empresa,
      idUnidadeSolicitada
    );

    if (!unidade || !unidade.id_unidade) {
      throw new Error(
        idUnidadeSolicitada
          ? "A unidade selecionada não pertence à empresa do recrutador."
          : "Nenhuma unidade encontrada para a empresa do recrutador. Cadastre uma unidade antes de criar a vaga."
      );
    }

    const tituloVaga = String(payload.titulo_vaga || payload.titulo || "").trim();
    const descricao = String(payload.descricao || "").trim();
    const area = String(payload.area || "").trim();
    const localizacao = String(payload.localizacao || payload.local || "").trim();
    const tipoContrato = String(payload.tipo_contrato || payload.contratacao || "CLT").trim();
    const modalidade = normalizarModalidade(payload.modalidade);

    const responsabilidadesTexto =
      typeof payload.responsabilidades === "string"
        ? payload.responsabilidades.trim()
        : formatarListaTexto(payload.requisitos?.responsabilidades);

    const diferenciaisTexto =
      typeof payload.diferenciais === "string"
        ? payload.diferenciais.trim()
        : formatarListaTexto(payload.requisitos?.diferenciais);

    const requisito = String(
      payload.requisito || montarTextoRequisitos(payload.requisitos)
    ).trim();

    const dataAbertura = formatarDataISO(payload.data_abertura);
    const dataEncerramento = formatarDataISO(
      payload.data_encerramento || adicionarDiasDataISO(dataAbertura, 30)
    );

    const quantidadeVagas = Number(payload.quantidade_vagas ?? 1);
    const remuneracao = Number(payload.remuneracao ?? 0);
    const cargaHoraria =
      payload.carga_horaria !== undefined &&
      payload.carga_horaria !== null &&
      payload.carga_horaria !== ""
        ? Number(payload.carga_horaria)
        : null;

    const statusVaga = String(payload.status_vaga || "Aberta").trim();

    if (!tituloVaga || !descricao) {
      throw new Error("Título da vaga e descrição são obrigatórios.");
    }

    if (!Number.isInteger(quantidadeVagas) || quantidadeVagas <= 0) {
      throw new Error("A quantidade de vagas deve ser um número inteiro maior que zero.");
    }

    if (Number.isNaN(remuneracao) || remuneracao < 0) {
      throw new Error("A remuneração deve ser um valor numérico válido.");
    }

    if (dataEncerramento < dataAbertura) {
      throw new Error("A data de encerramento não pode ser anterior à data de abertura.");
    }

    const etapasNormalizadas = normalizarEtapasPayload(payload.etapas);

    const vagaCriada = await VagaModel.criar({
      titulo_vaga: tituloVaga,
      descricao,
      area: area || null,
      localizacao: localizacao || null,
      tipo_contrato: tipoContrato,
      modalidade,
      carga_horaria: cargaHoraria,
      responsabilidades: responsabilidadesTexto || null,
      requisito,
      diferenciais: diferenciaisTexto || null,
      data_abertura: dataAbertura,
      data_encerramento: dataEncerramento,
      quantidade_vagas: quantidadeVagas,
      remuneracao,
      status_vaga: statusVaga,
      id_unidade: unidade.id_unidade,
      id_recrutador: recrutador.id_recrutador
    });

    try {
      const etapasCriadas = await VagaModel.criarEtapasProcesso(
        vagaCriada.id_vaga,
        etapasNormalizadas
      );

      return {
        vaga: {
          ...vagaCriada,
          etapa_processo: etapasCriadas
        },
        etapas: etapasCriadas,
        recrutador,
        unidade
      };
    } catch (erroEtapas) {
      try {
        await VagaModel.excluirPorId(vagaCriada.id_vaga);
      } catch {
        // Ignora falha secundária de limpeza
      }
      throw erroEtapas;
    }
  }

  static async listarDoRecrutador(idUsuarioRecrutador, recrutadorPreCarregado = null) {
    const recrutador =
      recrutadorPreCarregado || (await VagaModel.buscarRecrutadorPorUsuario(idUsuarioRecrutador));

    if (!recrutador || !recrutador.id_recrutador) {
      throw new Error("Perfil de recrutador não encontrado para o usuário autenticado.");
    }

    return await VagaModel.listarPorRecrutador(recrutador.id_recrutador);
  }

  static async listarDaEmpresa(idUsuarioEmpresa) {
    if (!idUsuarioEmpresa) {
      throw new Error("Usuário da empresa não autenticado.");
    }

    const empresa = await VagaModel.buscarEmpresaPorUsuario(idUsuarioEmpresa);
    if (!empresa || !empresa.id_empresa) {
      throw new Error("Perfil de empresa não encontrado para o usuário autenticado.");
    }

    const [unidades, recrutadores] = await Promise.all([
      VagaModel.listarUnidadesDaEmpresa(empresa.id_empresa),
      VagaModel.listarRecrutadoresDaEmpresa(empresa.id_empresa)
    ]);

    const idsUnidades = (unidades || []).map(u => u.id_unidade).filter(Boolean);
    const idsRecrutadores = (recrutadores || []).map(r => r.id_recrutador).filter(Boolean);

    const vagas = await VagaModel.listarPorEmpresa({
      idEmpresa: empresa.id_empresa,
      idsUnidades,
      idsRecrutadores
    });

    const nomeUnidade = unidades?.[0]?.nome_fantasia || "";
    const nomeEmpresa = empresa.razao_social || nomeUnidade || "Empresa";

    return (vagas || []).map(v => ({
      ...v,
      id_empresa: empresa.id_empresa,
      nome_empresa: nomeEmpresa,
      nome_recrutador: v.nome_recrutador || "Recrutador"
    }));
  }

  static async listarPublicas(filtros = {}) {
    const vagas = await VagaModel.listarPublicas();
    const termoBusca = String(filtros.cargo || filtros.busca || "").trim().toLowerCase();
    const termoLocal = String(filtros.localizacao || filtros.local || "")
      .split("-")[0]
      .trim()
      .toLowerCase();

    return (vagas || []).filter((v) => {
      const titulo = String(v.titulo_vaga || v.titulo || "").toLowerCase();
      const area = String(v.area || v.cargo || "").toLowerCase();
      const empresa = String(v.nome_empresa || v.empresa || "").toLowerCase();
      const descricao = String(v.descricao || "").toLowerCase();
      const local = String(v.localizacao || "").toLowerCase();

      const bateBusca =
        !termoBusca ||
        titulo.includes(termoBusca) ||
        area.includes(termoBusca) ||
        empresa.includes(termoBusca) ||
        descricao.includes(termoBusca);

      const bateLocal = !termoLocal || local.includes(termoLocal);

      return bateBusca && bateLocal;
    });
  }
}

export default VagaService;