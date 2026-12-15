import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

const PROFICIENCIAS_VALIDAS = [
    'Básico',
    'Intermediário',
    'Avançado',
    'Fluente',
    'Nativo'
];

function obterDb() {
    return supabaseAdmin || supabase;
}

function normalizarNomeIdioma(valor, fallbackExistente = undefined) {
    if (valor === undefined) {
        return fallbackExistente !== undefined ? fallbackExistente : '';
    }
    if (valor === null) return '';

    const limpo = String(valor).trim().slice(0, 100);
    if (!limpo) return '';

    return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}

function normalizarProficiencia(valor, obrigatoria = true, fallbackExistente = undefined) {
    if (valor === undefined || valor === null || String(valor).trim() === '') {
        if (fallbackExistente !== undefined) {
            return fallbackExistente;
        }
        if (obrigatoria) {
            const err = new Error('O nível de proficiência é obrigatório.');
            err.statusCode = 400;
            throw err;
        }
        return null;
    }

    const texto = String(valor).trim().toLowerCase();
    const mapa = {
        'basico': 'Básico',
        'básico': 'Básico',
        'intermediario': 'Intermediário',
        'intermediário': 'Intermediário',
        'avancado': 'Avançado',
        'avançado': 'Avançado',
        'fluente': 'Fluente',
        'nativo': 'Nativo'
    };

    const normalizada = mapa[texto];
    if (!normalizada || !PROFICIENCIAS_VALIDAS.includes(normalizada)) {
        const err = new Error(
            `Proficiência inválida. Use uma das opções: ${PROFICIENCIAS_VALIDAS.join(', ')}.`
        );
        err.statusCode = 400;
        throw err;
    }

    return normalizada;
}

function montarPayloadIdioma(dados = {}, idCandidato, fallbackExistente = null) {
    const nomeBruto = dados.nome ?? dados.idioma;
    const nome = normalizarNomeIdioma(nomeBruto, fallbackExistente?.nome);

    const profBruta = dados.proficiencia ?? dados.nivel ?? dados.nivel_proficiencia;
    const proficiencia = normalizarProficiencia(
        profBruta,
        !fallbackExistente,
        fallbackExistente?.proficiencia
    );

    if (!nome) {
        const err = new Error('O idioma é obrigatório.');
        err.statusCode = 400;
        throw err;
    }

    if (!proficiencia) {
        const err = new Error('O nível de proficiência é obrigatório.');
        err.statusCode = 400;
        throw err;
    }

    return {
        id_candidato: idCandidato,
        nome,
        proficiencia
    };
}

class CandidatoIdiomaModel {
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
            .from('idioma')
            .select('*')
            .eq('id_candidato', idCandidato)
            .order('id_idioma', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    static async criarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const payload = montarPayloadIdioma(dados, idCandidato);

        const { data: existentes, error: buscaErr } = await db
            .from('idioma')
            .select('id_idioma, nome')
            .eq('id_candidato', idCandidato);

        if (buscaErr) throw buscaErr;

        const duplicado = (existentes || []).find(
            (item) => String(item.nome || '').trim().toLowerCase() === payload.nome.toLowerCase()
        );

        if (duplicado) {
            const { data: atualizado, error: updErr } = await db
                .from('idioma')
                .update({
                    nome: payload.nome,
                    proficiencia: payload.proficiencia
                })
                .eq('id_idioma', duplicado.id_idioma)
                .eq('id_candidato', idCandidato)
                .select()
                .single();

            if (updErr) throw updErr;
            return atualizado;
        }

        const { data, error } = await db
            .from('idioma')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async atualizarParaUsuario(idUsuario, idIdioma, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idIdioma);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de idioma inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data: atual, error: buscaErr } = await db
            .from('idioma')
            .select('*')
            .eq('id_idioma', idNum)
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (buscaErr) throw buscaErr;
        if (!atual) {
            const err = new Error('Idioma não encontrado para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        const payload = montarPayloadIdioma(dados, idCandidato, atual);

        const { data, error } = await db
            .from('idioma')
            .update({
                nome: payload.nome,
                proficiencia: payload.proficiencia
            })
            .eq('id_idioma', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async removerParaUsuario(idUsuario, idIdioma) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idIdioma);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de idioma inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('idioma')
            .delete()
            .eq('id_idioma', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Idioma não encontrado para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidatoIdiomaModel;