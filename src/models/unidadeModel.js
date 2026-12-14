import { supabaseAdmin } from "../config/supabase.js";

const COLUNAS_UNIDADE = `
  id_unidade,
  id_empresa,
  nome_fantasia,
  cnpj,
  tipo_estabelecimento,
  id_endereco
`;

const COLUNAS_ENDERECO = `
  id_endereco,
  logradouro,
  numero,
  complemento,
  bairro,
  cidade,
  estado,
  cep
`;

function normalizarId(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function apenasDigitos(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}

export function formatarCep(valor) {
  const d = apenasDigitos(valor);
  if (d.length !== 8) return String(valor ?? "").trim();
  return d.replace(/^(\d{5})(\d{3})$/, "$1-$2");
}

function limparObjeto(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  );
}

async function anexarEnderecos(unidades = []) {
  if (!Array.isArray(unidades) || unidades.length === 0) return [];

  const idsEndereco = [
    ...new Set(
      unidades
        .map((u) => normalizarId(u.id_endereco))
        .filter(Boolean)
    )
  ];

  let mapaEnderecos = new Map();
  if (idsEndereco.length > 0) {
    const { data: enderecos, error: erroEnd } = await supabaseAdmin
      .from("endereco")
      .select(COLUNAS_ENDERECO)
      .in("id_endereco", idsEndereco);

    if (erroEnd) throw erroEnd;
    mapaEnderecos = new Map(
      (enderecos || []).map((end) => [Number(end.id_endereco), end])
    );
  }

  return unidades.map((u) => ({
    ...u,
    endereco: u.id_endereco ? mapaEnderecos.get(Number(u.id_endereco)) ?? null : null
  }));
}

class UnidadeModel {
  // --- Métodos originais (Matriz / fluxo da empresa) ---
  static async criar(id_empresa, id_endereco, dados = {}) {
    const tipoEstabelecimento =
      dados.tipo_estabelecimento || dados.tipo_unidade || "Matriz";

    const { data, error } = await supabaseAdmin
      .from("unidade")
      .insert({
        id_empresa,
        id_endereco,
        nome_fantasia: String(dados.nome_fantasia ?? "").trim().slice(0, 150),
        cnpj: apenasDigitos(dados.cnpj).slice(0, 18),
        tipo_estabelecimento: tipoEstabelecimento
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  static async buscarPorId(id_unidade) {
    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select("*")
      .eq("id_unidade", id_unidade)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  static async buscarPorEmpresa(id_empresa) {
    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select("*")
      .eq("id_empresa", id_empresa);

    if (error) {
      throw error;
    }

    return data;
  }

  static async atualizar(id_unidade, dados = {}) {
    const camposAtualizaveis = {};

    if (dados.nome_fantasia !== undefined) {
      camposAtualizaveis.nome_fantasia = String(dados.nome_fantasia).trim().slice(0, 150);
    }
    if (dados.cnpj !== undefined) {
      camposAtualizaveis.cnpj = apenasDigitos(dados.cnpj).slice(0, 18);
    }
    if (dados.tipo_estabelecimento !== undefined) {
      camposAtualizaveis.tipo_estabelecimento = dados.tipo_estabelecimento;
    } else if (dados.tipo_unidade !== undefined) {
      camposAtualizaveis.tipo_estabelecimento = dados.tipo_unidade;
    }
    if (dados.id_endereco !== undefined) {
      camposAtualizaveis.id_endereco = dados.id_endereco;
    }

    const { data, error } = await supabaseAdmin
      .from("unidade")
      .update(camposAtualizaveis)
      .eq("id_unidade", id_unidade)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  static async excluir(id_unidade) {
    const { error } = await supabaseAdmin
      .from("unidade")
      .delete()
      .eq("id_unidade", id_unidade);

    if (error) {
      throw error;
    }
  }

  // --- Métodos auxiliares para Filial, Endereço e contexto da empresa ---
  static async buscarPerfilUsuario(idUsuario) {
    if (!idUsuario) return null;

    const { data, error } = await supabaseAdmin
      .from("usuario")
      .select("id_usuario, perfil_usuario, ativo")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (error) throw error;
    return data ?? null;
  }

  static async buscarEmpresaPorUsuario(idUsuario) {
    if (!idUsuario) return null;

    const { data: empresaDireta, error: erroEmpresa } = await supabaseAdmin
      .from("empresa")
      .select("id_empresa, razao_social, id_usuario")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (erroEmpresa) throw erroEmpresa;
    if (empresaDireta) return empresaDireta;

    const { data: recrutador, error: erroRecrutador } = await supabaseAdmin
      .from("recrutador")
      .select("id_empresa")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (erroRecrutador) throw erroRecrutador;
    if (!recrutador?.id_empresa) return null;

    const { data: empresaVinculada, error: erroVinculada } = await supabaseAdmin
      .from("empresa")
      .select("id_empresa, razao_social, id_usuario")
      .eq("id_empresa", recrutador.id_empresa)
      .maybeSingle();

    if (erroVinculada) throw erroVinculada;
    return empresaVinculada ?? null;
  }

  static async buscarPorCnpj(cnpj, ignorarIdUnidade = null) {
    const digitos = apenasDigitos(cnpj);
    if (!digitos) return null;

    let query = supabaseAdmin
      .from("unidade")
      .select("id_unidade, cnpj")
      .eq("cnpj", digitos);

    if (ignorarIdUnidade) {
      query = query.neq("id_unidade", normalizarId(ignorarIdUnidade));
    }

    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data ?? null;
  }

  static async listarUnidadesDaEmpresa(id_empresa) {
    const idEmpresa = normalizarId(id_empresa);
    if (!idEmpresa) return [];

    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select(COLUNAS_UNIDADE)
      .eq("id_empresa", idEmpresa)
      .order("tipo_estabelecimento", { ascending: true })
      .order("nome_fantasia", { ascending: true });

    if (error) throw error;
    return anexarEnderecos(data ?? []);
  }

  static async buscarUnidadeDaEmpresaPorId(id_unidade, id_empresa) {
    const idUnidade = normalizarId(id_unidade);
    const idEmpresa = normalizarId(id_empresa);
    if (!idUnidade || !idEmpresa) return null;

    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select(COLUNAS_UNIDADE)
      .eq("id_unidade", idUnidade)
      .eq("id_empresa", idEmpresa)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const [unidadeComEndereco] = await anexarEnderecos([data]);
    return unidadeComEndereco ?? null;
  }

  static async criarEndereco(dados = {}) {
    const payload = limparObjeto({
      logradouro: String(dados.logradouro ?? "").trim().slice(0, 150),
      numero: String(dados.numero ?? "").trim().slice(0, 10),
      complemento: dados.complemento ? String(dados.complemento).trim().slice(0, 100) : null,
      bairro: String(dados.bairro ?? "").trim().slice(0, 100),
      cidade: String(dados.cidade ?? "").trim().slice(0, 100),
      estado: String(dados.estado ?? "").trim().toUpperCase().slice(0, 2),
      cep: formatarCep(dados.cep).slice(0, 9)
    });

    const { data, error } = await supabaseAdmin
      .from("endereco")
      .insert(payload)
      .select(COLUNAS_ENDERECO)
      .single();

    if (error) throw error;
    return data;
  }

  static async atualizarEndereco(id_endereco, dados = {}) {
    const idEndereco = normalizarId(id_endereco);
    if (!idEndereco) return null;

    const payload = limparObjeto({
      logradouro: dados.logradouro !== undefined ? String(dados.logradouro).trim().slice(0, 150) : undefined,
      numero: dados.numero !== undefined ? String(dados.numero).trim().slice(0, 10) : undefined,
      complemento:
        dados.complemento !== undefined
          ? (dados.complemento ? String(dados.complemento).trim().slice(0, 100) : null)
          : undefined,
      bairro: dados.bairro !== undefined ? String(dados.bairro).trim().slice(0, 100) : undefined,
      cidade: dados.cidade !== undefined ? String(dados.cidade).trim().slice(0, 100) : undefined,
      estado: dados.estado !== undefined ? String(dados.estado).trim().toUpperCase().slice(0, 2) : undefined,
      cep: dados.cep !== undefined ? formatarCep(dados.cep).slice(0, 9) : undefined
    });

    if (Object.keys(payload).length === 0) return null;

    const { data, error } = await supabaseAdmin
      .from("endereco")
      .update(payload)
      .eq("id_endereco", idEndereco)
      .select(COLUNAS_ENDERECO)
      .maybeSingle();

    if (error) throw error;
    return data ?? null;
  }

  static async excluirEndereco(id_endereco) {
    const idEndereco = normalizarId(id_endereco);
    if (!idEndereco) return null;

    const { data, error } = await supabaseAdmin
      .from("endereco")
      .delete()
      .eq("id_endereco", idEndereco)
      .select("id_endereco");

    if (error) throw error;
    return data?.[0] ?? null;
  }

  static async enderecoEmUso(id_endereco) {
    const idEndereco = normalizarId(id_endereco);
    if (!idEndereco) return false;

    const { data, error } = await supabaseAdmin
      .from("unidade")
      .select("id_unidade")
      .eq("id_endereco", idEndereco);

    if (error) throw error;
    return Array.isArray(data) && data.length > 0;
  }

  static async criarFilialComEndereco(dados = {}, id_empresa) {
    const idEmpresa = normalizarId(id_empresa);
    if (!idEmpresa) throw new Error("id_empresa inválido");

    const endereco = await UnidadeModel.criarEndereco(dados.endereco ?? {});

    try {
      const filial = await UnidadeModel.criar(idEmpresa, endereco.id_endereco, {
        ...dados,
        tipo_estabelecimento: dados.tipo_estabelecimento || "Filial"
      });
      return { ...filial, endereco };
    } catch (erro) {
      try {
        await UnidadeModel.excluirEndereco(endereco.id_endereco);
      } catch (erroLimpeza) {
        console.error("[UnidadeModel.criarFilialComEndereco] falha ao limpar endereço órfão:", erroLimpeza);
      }
      throw erro;
    }
  }

  static async editarFilialComEndereco(id_unidade, dados = {}, id_empresa) {
    const atual = await UnidadeModel.buscarUnidadeDaEmpresaPorId(id_unidade, id_empresa);
    if (!atual) return null;

    let endereco = atual.endereco ?? null;

    if (dados.endereco && Object.keys(dados.endereco).length > 0) {
      endereco = atual.id_endereco
        ? await UnidadeModel.atualizarEndereco(atual.id_endereco, dados.endereco)
        : await UnidadeModel.criarEndereco(dados.endereco);
    }

    const filial = await UnidadeModel.atualizar(id_unidade, {
      nome_fantasia: dados.nome_fantasia ?? dados.nomeFantasia,
      cnpj: dados.cnpj,
      id_endereco: endereco?.id_endereco
    });

    if (!filial) return null;
    return { ...filial, endereco };
  }

  static async removerFilialComEndereco(id_unidade, id_empresa) {
    const atual = await UnidadeModel.buscarUnidadeDaEmpresaPorId(id_unidade, id_empresa);
    if (!atual) return null;

    await UnidadeModel.excluir(id_unidade);

    if (atual.id_endereco) {
      try {
        const emUso = await UnidadeModel.enderecoEmUso(atual.id_endereco);
        if (!emUso) await UnidadeModel.excluirEndereco(atual.id_endereco);
      } catch (erro) {
        console.error("[UnidadeModel.removerFilialComEndereco] falha ao limpar endereço:", erro);
      }
    }

    return atual;
  }
}

export default UnidadeModel;