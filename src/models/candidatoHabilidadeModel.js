import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

function obterDb() {
    return supabaseAdmin || supabase;
}

function normalizarNomeHabilidade(valor, fallbackExistente = undefined) {
    if (valor === undefined) {
        return fallbackExistente !== undefined ? fallbackExistente : '';
    }
    if (valor === null) return '';

    const limpo = String(valor).trim().slice(0, 100);
    if (!limpo) return '';

    return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}

function montarPayloadHabilidade(dados = {}, idCandidato, fallbackExistente = null) {
    const nomeBruto = dados.nome_habilidade ?? dados.nome ?? dados.habilidade;
    const nomeHabilidade = normalizarNomeHabilidade(nomeBruto, fallbackExistente?.nome_habilidade);

    if (!nomeHabilidade) {
        const err = new Error('O nome da habilidade é obrigatório.');
        err.statusCode = 400;
        throw err;
    }

    return {
        id_candidato: idCandidato,
        nome_habilidade: nomeHabilidade
    };
}

class CandidatoHabilidadeModel {
    static async resolverIdCandidatoPorUsuario(idUsuario) {
        const candidato = await CandidatoModel.buscarPorIdUsuario(idUsuario);
        if (!candidato?.id_candidato) {
            const err = new Error('Perfil de candidato não encontrado. Complete os dados pessoais primeiro.');
            err.statusCode = 404;
            throw err;
        }
        return candidato.id_candidato;
    }

    static async listarPorUsuario(idUsuario) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);

        const { data, error } = await db
            .from('habilidade')
            .select('*')
            .eq('id_candidato', idCandidato)
            .order('id_habilidade', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    static async criarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const payload = montarPayloadHabilidade(dados, idCandidato);

        const { data: existentes, error: buscaErr } = await db
            .from('habilidade')
            .select('id_habilidade, nome_habilidade')
            .eq('id_candidato', idCandidato);

        if (buscaErr) throw buscaErr;

        const duplicada = (existentes || []).find(
            (item) =>
                String(item.nome_habilidade || '').trim().toLowerCase() ===
                payload.nome_habilidade.toLowerCase()
        );

        if (duplicada) {
            const { data: atualizada, error: updErr } = await db
                .from('habilidade')
                .update({
                    nome_habilidade: payload.nome_habilidade
                })
                .eq('id_habilidade', duplicada.id_habilidade)
                .eq('id_candidato', idCandidato)
                .select()
                .single();

            if (updErr) throw updErr;
            return atualizada;
        }

        const { data, error } = await db
            .from('habilidade')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async atualizarParaUsuario(idUsuario, idHabilidade, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idHabilidade);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de habilidade inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data: atual, error: buscaErr } = await db
            .from('habilidade')
            .select('*')
            .eq('id_habilidade', idNum)
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (buscaErr) throw buscaErr;
        if (!atual) {
            const err = new Error('Habilidade não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        const payload = montarPayloadHabilidade(dados, idCandidato, atual);

        const { data, error } = await db
            .from('habilidade')
            .update({
                nome_habilidade: payload.nome_habilidade
            })
            .eq('id_habilidade', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async removerParaUsuario(idUsuario, idHabilidade) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idHabilidade);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de habilidade inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('habilidade')
            .delete()
            .eq('id_habilidade', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Habilidade não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidatoHabilidadeModel;