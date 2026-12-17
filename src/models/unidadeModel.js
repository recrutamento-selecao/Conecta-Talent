import { supabaseAdmin } from "../config/supabase.js";

class UnidadeModel {
    static async salvarTransacao(idEmpresa, idUnidade, unidade, endereco) {
        const { data, error } = await supabaseAdmin.rpc('salvar_unidade_v4', {
            p_empresa:idEmpresa, p_id:idUnidade, p_tipo:'Filial', p_unidade:unidade, p_endereco:endereco
        });
        if(error) throw error;
        return data;
    }
    static async excluirTransacao(idEmpresa,idUnidade) {
        const { data,error } = await supabaseAdmin.rpc('excluir_filial_v4',{p_empresa:idEmpresa,p_id:Number(idUnidade)});
        if(error) throw error;
        return data;
    }
    static async criar(id_empresa, id_endereco, dados) {
        const tipoEstabelecimento =
            dados.tipo_estabelecimento || dados.tipo_unidade || "Matriz";

        const { data, error } = await supabaseAdmin
            .from("unidade")
            .insert({
                id_empresa,
                id_endereco,
                nome_fantasia: dados.nome_fantasia,
                cnpj: dados.cnpj,
                tipo_estabelecimento: tipoEstabelecimento,
                tipo_unidade: tipoEstabelecimento
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorId(id_unidade) {
        const { data, error } = await supabaseAdmin
            .from("unidade")
            .select("*")
            .eq("id_unidade", id_unidade)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorEmpresa(id_empresa) {
        const { data, error } = await supabaseAdmin
            .from("unidade")
            .select("*")
            .eq("id_empresa", id_empresa);

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizar(id_unidade, dados) {
        const camposAtualizaveis = {};

        if (dados.nome_fantasia !== undefined) camposAtualizaveis.nome_fantasia = dados.nome_fantasia;
        if (dados.cnpj !== undefined) camposAtualizaveis.cnpj = dados.cnpj;
        if (dados.tipo_estabelecimento !== undefined) {
            camposAtualizaveis.tipo_estabelecimento = dados.tipo_estabelecimento;
        } else if (dados.tipo_unidade !== undefined) {
            camposAtualizaveis.tipo_estabelecimento = dados.tipo_unidade;
        }
        if (camposAtualizaveis.tipo_estabelecimento !== undefined) camposAtualizaveis.tipo_unidade = camposAtualizaveis.tipo_estabelecimento;
        if (dados.id_endereco !== undefined) camposAtualizaveis.id_endereco = dados.id_endereco;

        const { data, error } = await supabaseAdmin
            .from("unidade")
            .update(camposAtualizaveis)
            .eq("id_unidade", id_unidade)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async listarComEndereco(idEmpresa) {
        const { data, error } = await supabaseAdmin.from('unidade').select('*,endereco(*)')
            .eq('id_empresa', idEmpresa).order('nome_fantasia');
        if (error) throw error;
        return data;
    }

    static async buscarComEndereco(idEmpresa, idUnidade) {
        const { data, error } = await supabaseAdmin.from('unidade').select('*,endereco(*)')
            .eq('id_empresa', idEmpresa).eq('id_unidade', idUnidade).maybeSingle();
        if (error) throw error;
        return data;
    }

    static async excluirFilial(idEmpresa, idUnidade) {
        const { data, error } = await supabaseAdmin.from('unidade').delete()
            .eq('id_empresa', idEmpresa).eq('id_unidade', idUnidade)
            .eq('tipo_estabelecimento', 'Filial').select('id_unidade').maybeSingle();
        if (error) throw error;
        return data;
    }

    static async excluir(id_unidade) {
        const { error } = await supabaseAdmin
            .from("unidade")
            .delete()
            .eq("id_unidade", id_unidade);

        if (error) {
            throw error;
        }
    }
}

export default UnidadeModel;
