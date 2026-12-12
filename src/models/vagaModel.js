import { supabaseAdmin } from "../config/supabase.js";

class VagaModel {
  static async buscarRecrutadorPorUsuario(id_usuario) {
    const { data, error } = await supabaseAdmin
      .from("recrutador")
      .select(`
        id_recrutador,
        cargo,
        id_usuario,
        id_empresa,
        empresa (
          id_empresa,
          razao_social,
          nome_fantasia
        )
      `)
      .eq("id_usuario", id_usuario)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  static async buscarUnidadeDaEmpresa(id_empresa, id_unidade = null) {
    let query = supabaseAdmin
      .from("unidade")
      .select("id_unidade, cnpj, nome_fantasia, tipo_estabelecimento, id_empresa, id_endereco")
      .eq("id_empresa", id_empresa);

    if (id_unidade) {
      query = query.eq("id_unidade", id_unidade);
    }

    const { data, error } = await query
      .order("id_unidade", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  static async criar(dados) {
    const { data, error } = await supabaseAdmin
      .from("vaga")
      .insert({
        titulo_vaga: String(dados.titulo_vaga || "").trim().slice(0, 150),
        descricao: String(dados.descricao || "").trim(),
        tipo_contrato: String(dados.tipo_contrato || "").trim().slice(0, 50),
        modalidade: String(dados.modalidade || "").trim().slice(0, 30),
        carga_horaria: dados.carga_horaria ?? null,
        requisito: String(dados.requisito || "").trim(),
        data_abertura: dados.data_abertura,
        data_encerramento: dados.data_encerramento,
        quantidade_vagas: dados.quantidade_vagas,
        remuneracao: dados.remuneracao,
        status_vaga: String(dados.status_vaga || "Aberta").trim().slice(0, 20),
        id_unidade: dados.id_unidade,
        id_recrutador: dados.id_recrutador
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  static async listarPorRecrutador(id_recrutador) {
    const { data, error } = await supabaseAdmin
      .from("vaga")
      .select("*")
      .eq("id_recrutador", id_recrutador)
      .order("id_vaga", { ascending: false });

    if (error) {
      throw error;
    }

    return data || [];
  }
}

export default VagaModel;