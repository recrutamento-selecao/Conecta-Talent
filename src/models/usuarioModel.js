import { connAdmin } from "../config/database.js";

class UsuarioModel {
    static async criar(id_usuario, perfil_usuario) {
        const { data, error } = await connAdmin
            .from("usuario")
            .insert({
                id_usuario: id_usuario,
                perfil_usuario: perfil_usuario
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await connAdmin
            .from("usuario")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) throw error;
    }
}

export default UsuarioModel;