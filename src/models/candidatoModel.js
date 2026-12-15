import { supabase, supabaseAdmin } from "../config/supabase.js";

function obterDb() {
    return supabaseAdmin || supabase;
}

class CandidatoModel {
    static async criar(dados) {
        const db = obterDb();

        const payload = {
            id_usuario: dados.id_usuario,
            id_endereco: dados.id_endereco ?? null,
            nome: String(dados.nome || "").trim().slice(0, 150),
            cpf: String(dados.cpf || "").trim().slice(0, 14),
            data_nascimento: dados.data_nascimento,
            linkedin: dados.linkedin ? String(dados.linkedin).trim().slice(0, 255) : null,
            url_portfolio: dados.url_portfolio
                ? String(dados.url_portfolio).trim().slice(0, 255)
                : null
        };

        const { data, error } = await db
            .from("candidato")
            .insert(payload)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorIdUsuario(id_usuario) {
        const db = obterDb();

        const { data, error } = await db
            .from("candidato")
            .select("*")
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizarPorIdUsuario(id_usuario, dados = {}) {
        const db = obterDb();
        const camposAtualizaveis = {};

        if (dados.id_endereco !== undefined) {
            camposAtualizaveis.id_endereco = dados.id_endereco;
        }
        if (dados.nome !== undefined) {
            camposAtualizaveis.nome = String(dados.nome).trim().slice(0, 150);
        }
        if (dados.cpf !== undefined) {
            camposAtualizaveis.cpf = String(dados.cpf).trim().slice(0, 14);
        }
        if (dados.data_nascimento !== undefined) {
            camposAtualizaveis.data_nascimento = dados.data_nascimento;
        }
        if (dados.linkedin !== undefined) {
            camposAtualizaveis.linkedin = dados.linkedin
                ? String(dados.linkedin).trim().slice(0, 255)
                : null;
        }
        if (dados.url_portfolio !== undefined) {
            camposAtualizaveis.url_portfolio = dados.url_portfolio
                ? String(dados.url_portfolio).trim().slice(0, 255)
                : null;
        }

        if (Object.keys(camposAtualizaveis).length === 0) {
            return await this.buscarPorIdUsuario(id_usuario);
        }

        const { data, error } = await db
            .from("candidato")
            .update(camposAtualizaveis)
            .eq("id_usuario", id_usuario)
            .select()
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_usuario) {
        const db = obterDb();

        const { error } = await db
            .from("candidato")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) {
            throw error;
        }
    }
}

export default CandidatoModel;
