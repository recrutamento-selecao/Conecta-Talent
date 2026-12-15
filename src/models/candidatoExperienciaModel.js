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

function normalizarTipoContrato(valor) {
    if (valor === undefined) return undefined;
    if (valor === null) return null;

    const texto = String(valor).trim();
    if (!texto) return null;

    const mapa = {
        'clt': 'CLT',
        'pj': 'PJ',
        'estágio': 'Estágio',
        'estagio': 'Estágio',
        'temporário': 'Temporário',
        'temporario': 'Temporário'
    };

    return mapa[texto.toLowerCase()] || texto.slice(0, 50);
}

function montarDescricaoExperiencia(dados = {}, fallbackExistente = null) {
    const descRaw = dados.descricao_experiencia ?? dados.descricao ?? dados.observacao;

    if (descRaw !== undefined) {
        const limpo = String(descRaw || '').trim();
        return limpo || null;
    }

    if (fallbackExistente?.descricao_experiencia !== undefined) {
        const limpoExistente = String(fallbackExistente.descricao_experiencia || '').trim();
        return limpoExistente || null;
    }

    return null;
}

function montarPayloadExperiencia(dados = {}, idCandidato, fallbackExistente = null) {
    const cargo = dados.cargo !== undefined
        ? String(dados.cargo || '').trim().slice(0, 100)
        : fallbackExistente?.cargo;

    const empresa = dados.empresa !== undefined
        ? String(dados.empresa || '').trim().slice(0, 150)
        : fallbackExistente?.empresa;

    const tipoContratoRaw = dados.tipo_contrato ?? dados.contrato;
    const tipoContratoNormalizado = normalizarTipoContrato(tipoContratoRaw);
    const tipoContrato = tipoContratoNormalizado !== undefined
        ? tipoContratoNormalizado
        : (fallbackExistente?.tipo_contrato ?? null);

    const empregoAtual = (dados.emprego_atual ?? dados.trabalho_atual ?? dados.atual) !== undefined
        ? Boolean(dados.emprego_atual ?? dados.trabalho_atual ?? dados.atual)
        : Boolean(fallbackExistente?.emprego_atual ?? false);

    const dataInicio = dados.data_inicio !== undefined || dados.inicio !== undefined || !fallbackExistente
        ? normalizarDataIso(dados.data_inicio ?? dados.inicio, true, 'data_inicio')
        : fallbackExistente.data_inicio;

    let dataFim = null;
    if (!empregoAtual) {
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

    if (!cargo || !empresa) {
        const err = new Error('Cargo e empresa são obrigatórios.');
        err.statusCode = 400;
        throw err;
    }

    const descricaoExperiencia = montarDescricaoExperiencia(dados, fallbackExistente);

    return {
        id_candidato: idCandidato,
        cargo,
        empresa,
        tipo_contrato: tipoContrato,
        emprego_atual: empregoAtual,
        data_inicio: dataInicio,
        data_fim: dataFim,
        descricao_experiencia: descricaoExperiencia
    };
}

class CandidatoExperienciaModel {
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
            .from('experiencia_profissional')
            .select('*')
            .eq('id_candidato', idCandidato)
            .order('data_inicio', { ascending: false })
            .order('id_experiencia', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    static async criarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const payload = montarPayloadExperiencia(dados, idCandidato);

        const { data, error } = await db
            .from('experiencia_profissional')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async atualizarParaUsuario(idUsuario, idExperiencia, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idExperiencia);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de experiência inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data: atual, error: buscaErr } = await db
            .from('experiencia_profissional')
            .select('*')
            .eq('id_experiencia', idNum)
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (buscaErr) throw buscaErr;
        if (!atual) {
            const err = new Error('Experiência profissional não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        const payload = montarPayloadExperiencia(dados, idCandidato, atual);

        const { data, error } = await db
            .from('experiencia_profissional')
            .update(payload)
            .eq('id_experiencia', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async removerParaUsuario(idUsuario, idExperiencia) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idExperiencia);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de experiência inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('experiencia_profissional')
            .delete()
            .eq('id_experiencia', idNum)
            .eq('id_candidato', idCandidato)
            .select()
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Experiência profissional não encontrada para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidatoExperienciaModel;