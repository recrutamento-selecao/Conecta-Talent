import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

function obterDb() {
    return supabaseAdmin || supabase;
}

function normalizarDataIso(valor, obrigatoria = true, nomeCampo = 'data') {
    if (valor === undefined || valor === null || String(valor).trim() === '') {
        if (obrigatoria) {
            const err = new Error(`O campo ${nomeCampo} é obrigatório.`);
            err.statusCode = 400;
            throw err;
        }
        return null;
    }

    const texto = String(valor).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
        return texto;
    }

    const matchBr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
    if (matchBr) {
        return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
    }

    const err = new Error(`Data inválida em ${nomeCampo}. Use dd/mm/aaaa ou aaaa-mm-dd.`);
    err.statusCode = 400;
    throw err;
}

function normalizarStatusFormacao(statusInput, cursandoAtualmente = false) {
    if (cursandoAtualmente) {
        return 'Em andamento';
    }

    const limpo = String(statusInput || '').trim();
    const mapa = {
        'em andamento': 'Em andamento',
        'cursando': 'Em andamento',
        'concluído': 'Concluído',
        'concluido': 'Concluído',
        'trancado': 'Trancado'
    };

    const normalizado = mapa[limpo.toLowerCase()];
    if (!normalizado) {
        const err = new Error(
            'Situação da formação inválida. Use "Em andamento", "Concluído" ou "Trancado".'
        );
        err.statusCode = 400;
        throw err;
    }

    return normalizado;
}

function montarPayloadFormacao(dados = {}, idCandidato, fallbackExistente = null) {
    const instituicao = dados.instituicao !== undefined
        ? String(dados.instituicao || '').trim().slice(0, 150)
        : fallbackExistente?.instituicao;

    const curso = dados.curso !== undefined
        ? String(dados.curso || '').trim().slice(0, 150)
        : fallbackExistente?.curso;

    const nivel = (dados.nivel ?? dados.grau ?? dados.grau_academico) !== undefined
        ? String(dados.nivel ?? dados.grau ?? dados.grau_academico ?? '').trim().slice(0, 50)
        : fallbackExistente?.nivel;

    const cursando = Boolean(dados.cursando ?? dados.cursando_atualmente ?? false);
    const statusRaw = dados.status_formacao ?? dados.situacao ?? fallbackExistente?.status_formacao;
    const statusFormacao = normalizarStatusFormacao(statusRaw, cursando);

    const dataInicio = dados.data_inicio !== undefined || dados.inicio !== undefined || !fallbackExistente
        ? normalizarDataIso(dados.data_inicio ?? dados.inicio, true, 'data_inicio')
        : fallbackExistente.data_inicio;

    let dataFim = null;
    if (!cursando && statusFormacao !== 'Em andamento') {
        const rawFim = dados.data_fim !== undefined || dados.fim !== undefined
            ? (dados.data_fim ?? dados.fim)
            : fallbackExistente?.data_fim;
        dataFim = normalizarDataIso(rawFim, false, 'data_fim');
    }

    if (dataInicio && dataFim && dataFim < dataInicio) {
        const err = new Error('A data de conclusão não pode ser anterior à data de início.');
        err.statusCode = 400;
        throw err;
    }

    const descricaoRaw = dados.descricao_formacao ?? dados.observacao ?? dados.descricao;
    let descricaoFormacao;
    if (descricaoRaw !== undefined && String(descricaoRaw).trim() !== '') {
        descricaoFormacao = String(descricaoRaw).trim().slice(0, 150);
    } else if (fallbackExistente?.descricao_formacao) {
        descricaoFormacao = fallbackExistente.descricao_formacao;
    } else {
        descricaoFormacao = `${curso || 'Formação'} — ${instituicao || 'Instituição'}`.slice(0, 150);
    }

    if (!instituicao || !curso || !nivel) {
        const err = new Error('Instituição, curso e grau/nível acadêmico são obrigatórios.');
        err.statusCode = 400;
        throw err;
    }

    return {
        id_candidato: idCandidato,
        instituicao,
        curso,
        nivel,
        status_formacao: statusFormacao,
        data_inicio: dataInicio,
        data_fim: dataFim,
        descricao_formacao: descricaoFormacao
    };
}

class CandidatoFormacaoModel {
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
            .from('formacao')
            .select('*')
            .eq('id_candidato', idCandidato)
            .order('data_inicio', { ascending: false })
            .order('id_formacao', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    static async criarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const payload = montarPayloadFormacao(dados, idCandidato);

        const { data, error } = await db
            .from('formacao')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async atualizarParaUsuario(idUsuario, idFormacao, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idFormacao);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de formação inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data: atual, error: buscaErr } = await db
            .from('formacao')
            .select('*')
            .eq('id_formacao', idNum)
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (buscaErr) throw buscaErr;
        if (!atual) {
            const err = new Error('Formação não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        const payload = montarPayloadFormacao(dados, idCandidato, atual);

        const { data, error } = await db
            .from('formacao')
            .update(payload)
            .eq('id_formacao', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async removerParaUsuario(idUsuario, idFormacao) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idFormacao);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de formação inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('formacao')
            .delete()
            .eq('id_formacao', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Formação não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidatoFormacaoModel;