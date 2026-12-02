import conn, { connAdmin } from "../config/database.js";

class VagaModel {
    static async criar(dados) {
        const { data, error } = await connAdmin
            .from("vaga")
            .insert(dados)
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async listar() {
        const { data, error } = await connAdmin
            .from("vaga")
            .select("*")
            .order("id_vaga", { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorId(id_vaga) {
        const { data, error } = await connAdmin
            .from("vaga")
            .select("*")
            .eq("id_vaga", id_vaga)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }
}

export default VagaModel;