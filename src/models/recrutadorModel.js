import { connAdmin } from "../config/database.js";

class RecrutadorModel {
    static async criar(dados) {
        const { data, error } = await connAdmin
            .from("recrutador")
            .insert({
                cargo: dados.cargo,
                id_usuario: dados.id_usuario,
                id_empresa: dados.id_empresa
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async listarPorEmpresa(id_empresa) {
        const { data, error } = await connAdmin
            .from("recrutador")
            .select(`
                *,
                usuario (
                    id_usuario,
                    perfil_usuario,
                    ativo,
                    data_registro
                )
            `)
            .eq("id_empresa", id_empresa);

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await connAdmin
            .from("recrutador")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) {
            throw error;
        }
    }
}

export default RecrutadorModel;