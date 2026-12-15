import { supabaseAdmin } from "../config/supabase.js";

function normalizarTexto(valor, maxLen = null) {
    if (valor === undefined || valor === null) return undefined;
    const limpo = String(valor).trim();
    return maxLen ? limpo.slice(0, maxLen) : limpo;
}

class EmpresaModel {
    static async criar(id_usuario, dados = {}) {
        const razaoSocial = normalizarTexto(dados.razao_social, 200);
        const tipoEmpresa = normalizarTexto(dados.tipo_empresa, 50);
        const porte = normalizarTexto(dados.porte, 50);

        const { data, error } = await supabaseAdmin
            .from("empresa")
            .insert({
                id_usuario,
                razao_social: razaoSocial ?? "",
                tipo_empresa: tipoEmpresa ?? null,
                porte: porte ?? null
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorUsuarioPerfilEmpresa(id_usuario) {
        if (!id_usuario) return null;

        const { data, error } = await supabaseAdmin
            .from("empresa")
            .select("*")
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorId(id_empresa) {
        if (!id_empresa) return null;

        const { data, error } = await supabaseAdmin
            .from("empresa")
            .select("*")
            .eq("id_empresa", id_empresa)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizar(id_empresa, dados = {}) {
        const camposAtualizaveis = {};

        if (dados.razao_social !== undefined) {
            camposAtualizaveis.razao_social = normalizarTexto(dados.razao_social, 200);
        }
        if (dados.tipo_empresa !== undefined) {
            camposAtualizaveis.tipo_empresa = normalizarTexto(dados.tipo_empresa, 50);
        }
        if (dados.porte !== undefined) {
            camposAtualizaveis.porte = normalizarTexto(dados.porte, 50);
        }

        const { data, error } = await supabaseAdmin
            .from("empresa")
            .update(camposAtualizaveis)
            .eq("id_empresa", id_empresa)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async excluir(id_empresa) {
        const { error } = await supabaseAdmin
            .from("empresa")
            .delete()
            .eq("id_empresa", id_empresa);

        if (error) {
            throw error;
        }
    }
}

export default EmpresaModel;