import { supabaseAdmin } from "../config/supabase.js";

class EnderecoModel {
    static async criar(dados) {
        const { data, error } = await supabaseAdmin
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

    static async buscarPorId(id_endereco) {
        const { data, error } = await supabaseAdmin
            .from("endereco")
            .select("*")
            .eq("id_endereco", id_endereco)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizar(id_endereco, dados) {
        const camposAtualizaveis = {};

        if (dados.logradouro !== undefined) camposAtualizaveis.logradouro = dados.logradouro;
        if (dados.numero !== undefined) camposAtualizaveis.numero = dados.numero;
        if (dados.complemento !== undefined) camposAtualizaveis.complemento = dados.complemento ?? null;
        if (dados.bairro !== undefined) camposAtualizaveis.bairro = dados.bairro;
        if (dados.cidade !== undefined) camposAtualizaveis.cidade = dados.cidade;
        if (dados.estado !== undefined) camposAtualizaveis.estado = dados.estado;
        if (dados.cep !== undefined) camposAtualizaveis.cep = dados.cep;

        const { data, error } = await supabaseAdmin
            .from("endereco")
            .update(camposAtualizaveis)
            .eq("id_endereco", id_endereco)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_endereco) {
        const { error } = await supabaseAdmin
            .from("endereco")
            .delete()
            .eq("id_endereco", id_endereco);

        if (error) {
            throw error;
        }
    }
}

export default EnderecoModel;
