import conn, { connAdmin } from "../config/database.js";
import vagaModel from "../models/vagaModel.js";

class VagaService {
  static async criarVaga(id_usuario, dados = {}) {
        console.log("DEBUG criarVaga:", { id_usuario, dados });
        const {
            titulo_vaga,
            descricao,
            tipo_contrato,
            modalidade,
            carga_horaria,
            requisicao,
            data_abertura,
            data_encerramento,
            quantidade_vagas,
            remuneracao,
            status_vaga,
            id_unidade
        } = dados;

        if (
            typeof titulo_vaga !== "string" || !titulo_vaga.trim() ||
            typeof tipo_contrato !== "string" || !tipo_contrato.trim() ||
            typeof modalidade !== "string" || !modalidade.trim() ||
            (typeof carga_horaria !== "string" && typeof carga_horaria !== "number") ||
            !String(carga_horaria).trim() ||
            typeof data_abertura !== "string" || !data_abertura.trim() ||
            typeof data_encerramento !== "string" || !data_encerramento.trim() ||
            !Number.isInteger(quantidade_vagas) || quantidade_vagas <= 0 ||
            !Number.isInteger(id_unidade) || id_unidade <= 0
        ) {
            throw new Error("Dados da vaga inválidos ou incompletos");
        }

        if (data_encerramento < data_abertura) {
            throw new Error("A data de encerramento não pode ser anterior à data de abertura");
        }

        const { data: recrutador, error: erroRecrutador } = await connAdmin
            .from("recrutador")
            .select("id_recrutador, id_empresa")
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (erroRecrutador) throw erroRecrutador;
        if (!recrutador) {
            throw new Error("Perfil de recrutador não encontrado para este usuário!");
        }

        const { data: unidade, error: erroUnidade } = await connAdmin
            .from("unidade")
            .select("id_unidade, id_empresa")
            .eq("id_unidade", id_unidade)
            .maybeSingle();

        if (erroUnidade) throw erroUnidade;
        if (!unidade) {
            throw new Error("Unidade não encontrada!");
        }

        if (unidade.id_empresa !== recrutador.id_empresa) {
            throw new Error("A unidade informada não pertence à empresa do recrutador!");
        }

        return vagaModel.criar({
            titulo_vaga: titulo_vaga.trim(),
            descricao: typeof descricao === "string" && descricao.trim() ? descricao.trim() : null,
            tipo_contrato: tipo_contrato.trim(),
            modalidade: modalidade.trim(),
            carga_horaria: String(carga_horaria).trim(),
            requisicao: typeof requisicao === "string" && requisicao.trim() ? requisicao.trim() : null,
            data_abertura,
            data_encerramento,
            quantidade_vagas,
            remuneracao: remuneracao ?? null,
            status_vaga: typeof status_vaga === "string" && status_vaga.trim() ? status_vaga.trim() : null,
            id_recrutador: recrutador.id_recrutador,
            id_unidade
        });
    }
}

export default VagaService;