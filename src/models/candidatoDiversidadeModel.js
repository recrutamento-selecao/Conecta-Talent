import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

function obterDb() {
    return supabaseAdmin || supabase;
}

function limparTexto(valor, maxLen = null, fallback = undefined) {
    if (valor === undefined) return fallback;
    if (valor === null) return null;
    const texto = String(valor).trim();
    if (!texto) return null;
    return maxLen ? texto.slice(0, maxLen) : texto;
}

function montarPayloadDiversidade(dados = {}, idCandidato, atual = null) {
    const src = dados.diversidade && typeof dados.diversidade === 'object' ? dados.diversidade : dados;

    return {
        id_candidato: idCandidato,
        raca_cor: limparTexto(
            src.raca_cor ?? src.raca,
            60,
            atual ? atual.raca_cor : null
        ),
        identidade_genero: limparTexto(
            src.identidade_genero ?? src.genero,
            60,
            atual ? atual.identidade_genero : null
        ),
        pcd: limparTexto(
            src.pcd,
            40,
            atual ? atual.pcd : null
        ),
        faixa_etaria: limparTexto(
            src.faixa_etaria ?? src.faixaEtaria ?? src.idade,
            40,
            atual ? atual.faixa_etaria : null
        ),
        orientacao_sexual: limparTexto(
            src.orientacao_sexual ?? src.orientacao,
            60,
            atual ? atual.orientacao_sexual : null
        ),
        pronomes: limparTexto(
            src.pronomes,
            60,
            atual ? atual.pronomes : null
        ),
        acessibilidade: limparTexto(
            src.acessibilidade,
            null,
            atual ? atual.acessibilidade : null
        ),
        atualizado_em: new Date().toISOString()
    };
}

class CandidatoDiversidadeModel {
    static async resolverIdCandidatoPorUsuario(idUsuario) {
        const candidato = await CandidatoModel.buscarPorIdUsuario(idUsuario);
        if (!candidato?.id_candidato) {
            const err = new Error('Perfil de candidato não encontrado. Complete os dados pessoais primeiro.');
            err.statusCode = 404;
            throw err;
        }
        return candidato.id_candidato;
    }

    static async buscarPorUsuario(idUsuario) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);

        const { data, error } = await db
            .from('diversidade')
            .select('*')
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (error) throw error;
        return data || null;
    }

    static async salvarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);

        const { data: atual, error: buscaErr } = await db
            .from('diversidade')
            .select('*')
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (buscaErr) throw buscaErr;

        const payload = montarPayloadDiversidade(dados, idCandidato, atual);

        const { data, error } = await db
            .from('diversidade')
            .upsert(payload, { onConflict: 'id_candidato' })
            .select()
            .single();

        if (error) throw error;
        return data;
    }
}

export default CandidatoDiversidadeModel;