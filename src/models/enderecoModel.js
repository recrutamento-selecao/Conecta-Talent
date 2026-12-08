import { connAdmin } from "../config/database.js";

class EnderecoModel {
    static async criar(dados) {
        const { data, error } = await connAdmin
            .from("endereco")
            .insert({
                logradouro: dados.logradouro,
                numero: dados.numero,
                complemento: dados.complemento ?? null,
                bairro: dados.bairro,
                cidade: dados.cidade,
                estado: dados.estado,
                cep: dados.cep
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_endereco) {
        const { error } = await connAdmin
            .from("endereco")
            .delete()
            .eq("id_endereco", id_endereco);

        if (error) {
            throw error;
        }
    }
}

export default EnderecoModel;