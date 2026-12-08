import { supabaseAdmin } from "../config/supabase.js";

class UsuarioModel {
    static async criar(id_usuario, perfil_usuario) {
        const { data, error } = await supabaseAdmin
            .from("usuario")
            .insert({
                id_usuario: id_usuario,
                perfil_usuario: perfil_usuario
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorId(id_usuario) {
        const { data, error } = await supabaseAdmin
            .from("usuario")
            .select("*")
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizarPerfil(id_usuario, perfil_usuario) {
        const { data, error } = await supabaseAdmin
            .from("usuario")
            .update({ perfil_usuario: perfil_usuario })
            .eq("id_usuario", id_usuario)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await supabaseAdmin
            .from("usuario")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) {
            throw error;
        }
    }
}

export default UsuarioModel;
