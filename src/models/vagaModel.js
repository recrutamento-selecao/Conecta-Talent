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
          tipo_empresa,
          porte
        )
      `)
      .eq("id_usuario", id_usuario)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  static async buscarEmpresaPorUsuario(id_usuario) {
    const { data, error } = await supabaseAdmin
      .from("empresa")
      .select("id_empresa, razao_social, tipo_empresa, porte, id_usuario")
      .eq("id_usuario", id_usuario)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  static async listarUnidadesDaEmpresa(id_empresa) {
    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select("id_unidade, cnpj, nome_fantasia, tipo_estabelecimento, id_empresa, id_endereco")
      .eq("id_empresa", id_empresa);

    if (error) {
      throw error;
    }

    return data || [];
  }

  static async listarRecrutadoresDaEmpresa(id_empresa) {
    const { data, error } = await supabaseAdmin
      .from("recrutador")
      .select("id_recrutador, cargo, id_usuario, id_empresa")
      .eq("id_empresa", id_empresa);

    if (error) {
      throw error;
    }

    return data || [];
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
        area: dados.area ? String(dados.area).trim().slice(0, 100) : null,
        localizacao: dados.localizacao ? String(dados.localizacao).trim().slice(0, 150) : null,
        tipo_contrato: String(dados.tipo_contrato || "").trim().slice(0, 50),
        modalidade: String(dados.modalidade || "").trim().slice(0, 30),
        carga_horaria: dados.carga_horaria ?? null,
        responsabilidades: dados.responsabilidades ? String(dados.responsabilidades).trim() : null,
        requisito: String(dados.requisito || "").trim(),
        diferenciais: dados.diferenciais ? String(dados.diferenciais).trim() : null,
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

  static async criarEtapasProcesso(id_vaga, etapas = []) {
    if (!id_vaga || !Array.isArray(etapas) || etapas.length === 0) {
      return [];
    }

    const linhas = etapas
      .map((etapa, idx) => {
        const nome =
          typeof etapa === "string"
            ? etapa.trim()
            : String(etapa?.nome || etapa?.nome_etapa || "").trim();
        if (!nome) return null;

        const ordemRaw =
          typeof etapa === "object" && etapa !== null
            ? Number(etapa.ordem_etapa ?? etapa.ordem ?? idx + 1)
            : idx + 1;

        const ordem_etapa = Number.isInteger(ordemRaw) && ordemRaw > 0 ? ordemRaw : idx + 1;

        return {
          id_vaga,
          nome_etapa: nome.slice(0, 100),
          ordem_etapa
        };
      })
      .filter(Boolean);

    if (linhas.length === 0) {
      return [];
    }

    const { data, error } = await supabaseAdmin
      .from("etapa_processo")
      .insert(linhas)
      .select("id_etapa, nome_etapa, ordem_etapa, id_vaga")
      .order("ordem_etapa", { ascending: true });

    if (error) {
      throw error;
    }

    return data || [];
  }

  static async excluirPorId(id_vaga) {
    const { error } = await supabaseAdmin
      .from("vaga")
      .delete()
      .eq("id_vaga", id_vaga);

    if (error) {
      throw error;
    }
  }

  static async listarPorRecrutador(id_recrutador) {
    const { data, error } = await supabaseAdmin
      .from("vaga")
      .select(`
        *,
        etapa_processo (
          id_etapa,
          nome_etapa,
          ordem_etapa
        )
      `)
      .eq("id_recrutador", id_recrutador)
      .order("id_vaga", { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map(vaga => ({
      ...vaga,
      etapa_processo: Array.isArray(vaga.etapa_processo)
        ? [...vaga.etapa_processo].sort((a, b) => a.ordem_etapa - b.ordem_etapa)
        : []
    }));
  }

  static async listarPorEmpresa({ idsUnidades = [], idsRecrutadores = [] }) {
    const unidadesLimpa = [...new Set((idsUnidades || []).map(Number).filter(Number.isInteger))];
    const recrutadoresLimpa = [...new Set((idsRecrutadores || []).map(Number).filter(Number.isInteger))];

    if (unidadesLimpa.length === 0 && recrutadoresLimpa.length === 0) {
      return [];
    }

    const filtrosOr = [];
    if (unidadesLimpa.length > 0) {
      filtrosOr.push(`id_unidade.in.(${unidadesLimpa.join(",")})`);
    }
    if (recrutadoresLimpa.length > 0) {
      filtrosOr.push(`id_recrutador.in.(${recrutadoresLimpa.join(",")})`);
    }

    const { data, error } = await supabaseAdmin
      .from("vaga")
      .select(`
        *,
        etapa_processo (
          id_etapa,
          nome_etapa,
          ordem_etapa
        )
      `)
      .or(filtrosOr.join(","))
      .order("id_vaga", { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map(vaga => ({
      ...vaga,
      etapa_processo: Array.isArray(vaga.etapa_processo)
        ? [...vaga.etapa_processo].sort((a, b) => a.ordem_etapa - b.ordem_etapa)
        : []
    }));
  }

  static async listarPublicas() {
    const { data, error } = await supabaseAdmin
      .from("vaga")
      .select(`
        *,
        unidade (
          id_unidade,
          nome_fantasia,
          id_empresa,
          empresa (
            id_empresa,
            razao_social
          )
        )
      `)
      .order("id_vaga", { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map((v) => {
      const razaoSocial = v.unidade?.empresa?.razao_social || "";
      const nomeUnidade = v.unidade?.nome_fantasia || "";
      const nomeEmpresa = razaoSocial || nomeUnidade || "Empresa";

      return {
        ...v,
        id: v.id_vaga,
        titulo: v.titulo_vaga,
        empresa: nomeEmpresa,
        nome_empresa: nomeEmpresa,
        contrato: v.tipo_contrato,
        modelo: v.modalidade,
        salario: v.remuneracao
      };
    });
  }
}

export default VagaModel;