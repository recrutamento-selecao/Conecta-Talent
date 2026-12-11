import { supabaseAdmin } from "../config/supabase.js";

class RecrutadorModel {
    static async criar(dados) {
        const { data, error } = await supabaseAdmin
            .from("recrutador")
            .insert({
                cargo: String(dados.cargo || "").trim().slice(0, 100),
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
        const { data, error } = await supabaseAdmin
            .from("recrutador")
            .select(`
                id_recrutador,
                cargo,
                id_usuario,
                id_empresa,
                usuario (
                    id_usuario,
                    perfil_usuario,
                    ativo,
                    data_registro
                )
            `)
            .eq("id_empresa", id_empresa)
            .order("id_recrutador", { ascending: false });

        if (error) {
            throw error;
        }

        return data || [];
    }

    static async buscarPorUsuarioEEmpresa(id_usuario, id_empresa) {
        const { data, error } = await supabaseAdmin
            .from("recrutador")
            .select("*")
            .eq("id_usuario", id_usuario)
            .eq("id_empresa", id_empresa)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await supabaseAdmin
            .from("recrutador")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) {
            throw error;
        }
    }
}

export default RecrutadorModel;