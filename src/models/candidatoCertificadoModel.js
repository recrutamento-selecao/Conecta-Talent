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

function normalizarDataIso(valor, fallback = null) {
    if (!valor) return fallback;
    const texto = String(valor).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
    const matchBr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
    if (matchBr) return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
    return fallback;
}

function normalizarCargaHoraria(valor, fallback = 0) {
    if (valor === undefined || valor === null || valor === '') return fallback;
    const num = Number(String(valor).replace(/\D/g, ''));
    if (!Number.isFinite(num) || num < 0) return fallback;
    return Math.trunc(num);
}

function montarPayloadCertificado(dados = {}, idCandidato) {
    const src = dados.certificado && typeof dados.certificado === 'object' ? dados.certificado : dados;

    const nomeCertificado = limparTexto(
        src.nome_certificado ?? src.nome ?? src.curso,
        150,
        null
    );
    const instituicao = limparTexto(src.instituicao, 150, null);
    const dataInicio = normalizarDataIso(src.data_inicio, null);
    const dataFim = normalizarDataIso(src.data_fim, null);
    const hojeIso = new Date().toISOString().slice(0, 10);
    const dataEmissao = normalizarDataIso(
        src.data_emissao,
        dataFim || dataInicio || hojeIso
    );

    return {
        id_candidato: idCandidato,
        nome_certificado: nomeCertificado,
        instituicao,
        carga_horaria: normalizarCargaHoraria(src.carga_horaria ?? src.horas, 0),
        data_emissao: dataEmissao,
        codigo_validacao: limparTexto(src.codigo_validacao ?? src.codigo, 100, null),
        url_validacao: limparTexto(src.url_validacao ?? src.url, 255, null)
    };
}

class CandidatoCertificadoModel {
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
            .from('certificado')
            .select('*')
            .eq('id_candidato', idCandidato)
            .order('data_emissao', { ascending: false })
            .order('id_certificado', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    static async criarParaUsuario(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const payload = montarPayloadCertificado(dados, idCandidato);

        if (!payload.nome_certificado) {
            const err = new Error('O nome do curso/certificado é obrigatório.');
            err.statusCode = 400;
            throw err;
        }

        if (!payload.instituicao) {
            const err = new Error('A instituição é obrigatória.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('certificado')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    static async removerParaUsuario(idUsuario, idCertificado) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idCertificado);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de certificado inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('certificado')
            .delete()
            .eq('id_certificado', idNum)
            .eq('id_candidato', idCandidato)
            .select('id_certificado')
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Certificado não encontrado para este candidato.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidatoCertificadoModel;