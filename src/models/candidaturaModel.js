import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

const SELECT_CANDIDATURA_COMPLETA = `
    id_candidatura,
    data_candidatura,
    status_candidatura,
    pretensao_salarial,
    disponibilidade,
    id_candidato,
    id_vaga,
    id_curriculo,
    vaga (
        id_vaga,
        titulo_vaga,
        descricao,
        tipo_contrato,
        modalidade,
        carga_horaria,
        requisito,
        data_abertura,
        data_encerramento,
        quantidade_vagas,
        remuneracao,
        status_vaga,
        area,
        localizacao,
        responsabilidades,
        diferenciais,
        id_unidade,
        id_recrutador,
        unidade:id_unidade (
            id_unidade,
            cnpj,
            nome_fantasia,
            tipo_estabelecimento,
            id_empresa,
            id_endereco
        )
    ),
    curriculo (
        id_curriculo,
        nome_curriculo,
        resumo_profissional,
        caminho_arquivo,
        data_atualizacao
    )
`;

function obterDb() {
    return supabaseAdmin || supabase;
}

function limparTexto(valor, maxLen = null, fallback = null) {
    if (valor === undefined || valor === null) return fallback;
    const texto = String(valor).trim();
    if (!texto) return fallback;
    return maxLen ? texto.slice(0, maxLen) : texto;
}

function normalizarPretensao(valor) {
    if (valor === undefined || valor === null || valor === '') return null;
    if (typeof valor === 'number') {
        return Number.isFinite(valor) && valor >= 0 ? Number(valor.toFixed(2)) : null;
    }
    const limpo = String(valor)
        .trim()
        .replace(/[^\d,.-]/g, '')
        .replace(/\.(?=\d{3}(?:\D|$))/g, '')
        .replace(',', '.');
    const num = Number(limpo);
    if (!Number.isFinite(num) || num < 0) return null;
    return Number(num.toFixed(2));
}

function extrairAreaCurriculo(resumoProfissional = '') {
    const match = String(resumoProfissional || '').match(/\[AREA:\s*([^\]]+)\]/i);
    return match ? match[1].trim() : null;
}

function formatarCandidatura(row) {
    const vaga = row.vaga || {};
    const unidade = vaga.unidade || {};
    const curriculo = row.curriculo || {};
    const nomeUnidade =
        unidade.nome_fantasia ||
        unidade.nome_unidade ||
        unidade.nome ||
        '';

    return {
        ...row,
        nome_unidade: nomeUnidade,
        empresa: nomeUnidade,
        unidade: nomeUnidade ? { ...unidade, nome_fantasia: nomeUnidade } : unidade,
        vaga_titulo: vaga.titulo_vaga || '',
        area: vaga.area || extrairAreaCurriculo(curriculo.resumo_profissional) || '',
        localizacao: vaga.localizacao || '',
        modalidade: vaga.modalidade || '',
        curriculo_nome: curriculo.nome_curriculo || ''
    };
}

class CandidaturaModel {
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
            .from('candidatura')
            .select(SELECT_CANDIDATURA_COMPLETA)
            .eq('id_candidato', idCandidato)
            .order('data_candidatura', { ascending: false });

        if (error) throw error;
        return (data || []).map(formatarCandidatura);
    }

    static async buscarPorId(idUsuario, idCandidatura) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);
        const idNum = Number(idCandidatura);

        if (!Number.isInteger(idNum) || idNum <= 0) {
            const err = new Error('ID de candidatura inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('candidatura')
            .select(SELECT_CANDIDATURA_COMPLETA)
            .eq('id_candidatura', idNum)
            .eq('id_candidato', idCandidato)
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            const err = new Error('Candidatura não encontrada.');
            err.statusCode = 404;
            throw err;
        }

        return formatarCandidatura(data);
    }

    static async candidatar(idUsuario, dados = {}) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);

        const idVaga = Number(dados.id_vaga ?? dados.idVaga);
        const idCurriculo = Number(dados.id_curriculo ?? dados.idCurriculo);

        if (!Number.isInteger(idVaga) || idVaga <= 0) {
            const err = new Error('Vaga inválida ou não informada.');
            err.statusCode = 400;
            throw err;
        }

        if (!Number.isInteger(idCurriculo) || idCurriculo <= 0) {
            const err = new Error('Currículo inválido ou não informado.');
            err.statusCode = 400;
            throw err;
        }

        const [{ data: vaga, error: errVaga }, { data: curriculo, error: errCurr }] = await Promise.all([
            db
                .from('vaga')
                .select('id_vaga, status_vaga')
                .eq('id_vaga', idVaga)
                .maybeSingle(),
            db
                .from('curriculo')
                .select('id_curriculo')
                .eq('id_curriculo', idCurriculo)
                .eq('id_candidato', idCandidato)
                .maybeSingle()
        ]);

        if (errVaga) throw errVaga;
        if (!vaga) {
            const err = new Error('Vaga não encontrada.');
            err.statusCode = 404;
            throw err;
        }

        if (errCurr) throw errCurr;
        if (!curriculo) {
            const err = new Error('Currículo não encontrado ou não pertence a este candidato.');
            err.statusCode = 404;
            throw err;
        }

        const payload = {
            id_candidato: idCandidato,
            id_vaga: idVaga,
            id_curriculo: idCurriculo,
            status_candidatura: limparTexto(dados.status_candidatura, 30, 'Enviada'),
            pretensao_salarial: normalizarPretensao(dados.pretensao_salarial ?? dados.pretensaoSalarial),
            disponibilidade: limparTexto(dados.disponibilidade, 50, 'Imediata')
        };

        const { data, error } = await db
            .from('candidatura')
            .insert(payload)
            .select(SELECT_CANDIDATURA_COMPLETA)
            .single();

        if (error) {
            if (error.code === '23505') {
                const err = new Error('Você já se candidatou para esta vaga.');
                err.statusCode = 409;
                throw err;
            }
            throw error;
        }

        return formatarCandidatura(data);
    }

    static async excluir(idUsuario, idsOuId) {
        const db = obterDb();
        const idCandidato = await this.resolverIdCandidatoPorUsuario(idUsuario);

        const bruto = Array.isArray(idsOuId) ? idsOuId : [idsOuId];
        const idsValidos = bruto
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0);

        if (!idsValidos.length) {
            const err = new Error('ID de candidatura inválido.');
            err.statusCode = 400;
            throw err;
        }

        const { data, error } = await db
            .from('candidatura')
            .delete()
            .eq('id_candidato', idCandidato)
            .in('id_candidatura', idsValidos)
            .select('id_candidatura');

        if (error) throw error;
        if (!data || data.length === 0) {
            const err = new Error('Nenhuma candidatura encontrada para exclusão.');
            err.statusCode = 404;
            throw err;
        }

        return data;
    }
}

export default CandidaturaModel;