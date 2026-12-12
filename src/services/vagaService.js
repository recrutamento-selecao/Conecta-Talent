import VagaModel from "../models/vagaModel.js";

const MODALIDADES_VALIDAS = new Set([
  "Presencial",
  "Hibrido",
  "Remoto",
  "Trabalho externo"
]);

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

function montarTextoRequisitos(requisitos = {}) {
  const partes = [];

  if (Array.isArray(requisitos.responsabilidades) && requisitos.responsabilidades.length > 0) {
    partes.push(`Responsabilidades:\n- ${requisitos.responsabilidades.join("\n- ")}`);
  }

  if (Array.isArray(requisitos.obrigatorios) && requisitos.obrigatorios.length > 0) {
    partes.push(`Requisitos obrigatórios:\n- ${requisitos.obrigatorios.join("\n- ")}`);
  }

  if (Array.isArray(requisitos.diferenciais) && requisitos.diferenciais.length > 0) {
    partes.push(`Diferenciais:\n- ${requisitos.diferenciais.join("\n- ")}`);
  }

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

class VagaService {
  static async criar(idUsuarioRecrutador, payload, recrutadorPreCarregado = null) {
    const recrutador =
      recrutadorPreCarregado || (await VagaModel.buscarRecrutadorPorUsuario(idUsuarioRecrutador));

    if (!recrutador || !recrutador.id_recrutador) {
      throw new Error(
        "Perfil de recrutador não encontrado para o usuário autenticado."
      );
    }

    const unidade = await VagaModel.buscarUnidadeDaEmpresa(
      recrutador.id_empresa,
      payload.id_unidade ? Number(payload.id_unidade) : null
    );

    if (!unidade || !unidade.id_unidade) {
      throw new Error(
        "Nenhuma unidade encontrada para a empresa do recrutador. Cadastre uma unidade antes de criar a vaga."
      );
    }

    const tituloVaga = String(payload.titulo_vaga || payload.titulo || "").trim();
    const descricao = String(payload.descricao || "").trim();
    const tipoContrato = String(payload.tipo_contrato || payload.contratacao || "CLT").trim();
    const modalidade = normalizarModalidade(payload.modalidade);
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

    const vagaCriada = await VagaModel.criar({
      titulo_vaga: tituloVaga,
      descricao,
      tipo_contrato: tipoContrato,
      modalidade,
      carga_horaria: cargaHoraria,
      requisito,
      data_abertura: dataAbertura,
      data_encerramento: dataEncerramento,
      quantidade_vagas: quantidadeVagas,
      remuneracao,
      status_vaga: statusVaga,
      id_unidade: unidade.id_unidade,
      id_recrutador: recrutador.id_recrutador
    });

    return {
      vaga: vagaCriada,
      recrutador,
      unidade
    };
  }

  static async listarDoRecrutador(idUsuarioRecrutador, recrutadorPreCarregado = null) {
    const recrutador =
      recrutadorPreCarregado || (await VagaModel.buscarRecrutadorPorUsuario(idUsuarioRecrutador));

    if (!recrutador || !recrutador.id_recrutador) {
      throw new Error("Perfil de recrutador não encontrado para o usuário autenticado.");
    }

    return await VagaModel.listarPorRecrutador(recrutador.id_recrutador);
  }
}

export default VagaService;