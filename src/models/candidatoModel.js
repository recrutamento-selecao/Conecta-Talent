import { connAdmin } from "../config/database.js";

class CandidatoModel {
    static async criar(dados) {
        const { data, error } = await connAdmin
            .from("candidato")
            .insert({
                id_usuario: dados.id_usuario,
                id_endereco: dados.id_endereco,
                nome: dados.nome,
                cpf: dados.cpf,
                telefone: dados.telefone,
                data_nascimento: dados.data_nascimento,
                linkedin: dados.linkedin || null,
                url_portfolio: dados.url_portfolio || null
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await connAdmin
            .from("candidato")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) throw error;
    }
}

export default CandidatoModel;