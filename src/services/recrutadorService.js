import conn from "../config/database.js";

class RecrutadorService {
  static async completarPerfil(id_usuario, dados = {}) {
    const cargo = dados.cargo?.trim();
    const id_empresa = Number(dados.id_empresa);

    if (!cargo) {
      throw new Error("O campo 'cargo' é obrigatório.");
    }

    if (!dados.id_empresa || Number.isNaN(id_empresa)) {
      throw new Error("O campo 'id_empresa' deve ser um número válido.");
    }

    const { data: empresa, error: empresaError } = await conn
      .from("empresa")
      .select("id_empresa")
      .eq("id_empresa", id_empresa)
      .maybeSingle();

    if (empresaError) {
      throw new Error(`Erro ao validar empresa: ${empresaError.message}`);
    }

    if (!empresa) {
      throw new Error("Empresa não encontrada.");
    }

    const { data, error } = await conn
      .from("recrutador")
      .insert([
        {
          id_usuario,
          id_empresa,
          cargo,
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }
}

export default RecrutadorService;