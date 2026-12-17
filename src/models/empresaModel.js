import { supabaseAdmin } from "../config/supabase.js";

class EmpresaModel {
    static async salvarTransacao(idUsuario, empresa, unidade, endereco, telefones) {
        const { data, error } = await supabaseAdmin.rpc('salvar_empresa_v4', {
            p_usuario:idUsuario, p_empresa:empresa, p_unidade:unidade, p_endereco:endereco, p_telefones:telefones
        });
        if (error) throw error;
        return data;
    }
    static async criar(id_usuario, dados) {
        const { data, error } = await supabaseAdmin
            .from("empresa")
            .insert({
                id_usuario,
                razao_social: dados.razao_social,
                tipo_empresa: dados.tipo_empresa,
                porte: dados.porte
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorUsuarioPerfilEmpresa(id_usuario) {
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

    static async atualizar(id_empresa, dados) {
        const camposAtualizaveis = {};

        if (dados.razao_social !== undefined) camposAtualizaveis.razao_social = dados.razao_social;
        if (dados.tipo_empresa !== undefined) camposAtualizaveis.tipo_empresa = dados.tipo_empresa;
        if (dados.porte !== undefined) camposAtualizaveis.porte = dados.porte;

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