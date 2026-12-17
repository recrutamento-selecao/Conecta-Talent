import { supabaseAdmin } from "../config/supabase.js";

class CandidatoModel {
    static async criarPerfilOAuth(idUsuario, dados) {
        const {data,error} = await supabaseAdmin.rpc('completar_candidato_oauth_v54',{
            p_usuario:idUsuario,p_candidato:dados.candidato,p_endereco:dados.endereco,p_telefone:dados.telefone
        });
        if(error) throw error;
        return data;
    }

    static async criar(dados) {
        const { data, error } = await supabaseAdmin
            .from("candidato")
            .insert({
                id_usuario: dados.id_usuario,
                id_endereco: dados.id_endereco,
                nome: dados.nome,
                cpf: dados.cpf,
                // Telefone persistido em usuario_telefone pelo AuthService.
                data_nascimento: dados.data_nascimento,
                linkedin: dados.linkedin || null,
                url_portfolio: dados.url_portfolio || null
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async buscarPorIdUsuario(id_usuario) {
        const { data, error } = await supabaseAdmin
            .from("candidato")
            .select("*")
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    static async atualizarPorIdUsuario(id_usuario, dados) {
        const camposAtualizaveis = {};

        if (dados.id_endereco !== undefined) camposAtualizaveis.id_endereco = dados.id_endereco;
        if (dados.nome !== undefined) camposAtualizaveis.nome = dados.nome;
        if (dados.cpf !== undefined) camposAtualizaveis.cpf = dados.cpf;
        if (dados.data_nascimento !== undefined) camposAtualizaveis.data_nascimento = dados.data_nascimento;
        if (dados.linkedin !== undefined) camposAtualizaveis.linkedin = dados.linkedin || null;
        if (dados.url_portfolio !== undefined) camposAtualizaveis.url_portfolio = dados.url_portfolio || null;

        const { data, error } = await supabaseAdmin
            .from("candidato")
            .update(camposAtualizaveis)
            .eq("id_usuario", id_usuario)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return data;
    }

    static async obterPerfilCompleto(clienteAutenticado) {
        const { data, error } = await clienteAutenticado.rpc('obter_perfil_candidato');
        if (error) throw error;
        return data;
    }

    static async salvarPerfilCompleto(clienteAutenticado, dados) {
        const { data, error } = await clienteAutenticado.rpc('salvar_perfil_candidato', { dados });
        if (error) throw error;
        return data;
    }

    static async excluir(id_usuario) {
        const { error } = await supabaseAdmin
            .from("candidato")
            .delete()
            .eq("id_usuario", id_usuario);

        if (error) {
            throw error;
        }
    }
}

export default CandidatoModel;