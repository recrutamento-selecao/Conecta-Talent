import { supabase, supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from './candidatoModel.js';

function obterDb() {
    return supabaseAdmin || supabase;
}

function limparDigitos(valor = '') {
    return String(valor || '').replace(/\D/g, '');
}

function textoOuNulo(valor, maxLen) {
    if (valor === undefined || valor === null) return undefined;
    const limpo = String(valor).trim();
    if (!limpo) return null;
    return maxLen ? limpo.slice(0, maxLen) : limpo;
}

function formatarCep(valor = '') {
    const digitos = limparDigitos(valor).slice(0, 8);
    if (digitos.length === 8) {
        return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
    }
    return String(valor || '').trim().slice(0, 9);
}

function normalizarDataIso(valor) {
    if (valor === undefined || valor === null) return undefined;
    const texto = String(valor).trim();
    if (!texto) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
        return texto;
    }

    const matchBr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
    if (matchBr) {
        return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
    }

    const erroData = new Error('Data de nascimento inválida. Use o formato dd/mm/aaaa.');
    erroData.statusCode = 400;
    throw erroData;
}

function separarTelefone(valorFormatado = '', ddiPadrao = '55') {
    const digitos = limparDigitos(valorFormatado);
    if (digitos.length < 10) return null;

    const ddi = String(ddiPadrao || '55').replace(/\D/g, '').slice(0, 3) || '55';
    const ddd = digitos.slice(0, 2);
    const numero = digitos.slice(2, 11);
    return { ddi, ddd, numero };
}

class CandidatoPerfilModel {
    static async obterPerfilCompleto(idUsuario) {
        const db = obterDb();
        const candidato = await CandidatoModel.buscarPorIdUsuario(idUsuario);

        let endereco = null;
        if (candidato?.id_endereco) {
            const { data: endData, error: endError } = await db
                .from('endereco')
                .select('*')
                .eq('id_endereco', candidato.id_endereco)
                .maybeSingle();

            if (endError) throw endError;
            endereco = endData || null;
        }

        const { data: vinculosTel, error: telError } = await db
            .from('usuario_telefone')
            .select('id_usuario, id_telefone, tipo_telefone, telefone(*)')
            .eq('id_usuario', idUsuario);

        if (telError) throw telError;

        const telefones = (vinculosTel || []).map((item) => ({
            id_usuario: item.id_usuario,
            id_telefone: item.id_telefone,
            tipo_telefone: item.tipo_telefone,
            telefone: Array.isArray(item.telefone) ? item.telefone[0] : item.telefone
        }));

        if (!candidato) {
            return {
                candidato: {
                    id_usuario: idUsuario,
                    endereco,
                    telefones
                },
                endereco,
                telefones
            };
        }

        return {
            candidato: {
                ...candidato,
                endereco,
                telefones
            },
            endereco,
            telefones
        };
    }

    static async salvarEndereco(idEnderecoAtual, enderecoInput = {}) {
        const db = obterDb();

        const cepFormatado = formatarCep(enderecoInput.cep);
        const logradouro = String(enderecoInput.logradouro || '').trim().slice(0, 150);
        const numero = String(enderecoInput.numero || '').trim().slice(0, 10);
        const complemento = enderecoInput.complemento
            ? String(enderecoInput.complemento).trim().slice(0, 100)
            : null;
        const bairro = String(enderecoInput.bairro || '').trim().slice(0, 100);
        const cidade = String(enderecoInput.cidade || '').trim().slice(0, 100);
        const estado = String(enderecoInput.estado || '').trim().slice(0, 2).toUpperCase();

        const obrigatoriosPreenchidos =
            cepFormatado && logradouro && numero && bairro && cidade && estado;

        if (!obrigatoriosPreenchidos) {
            return idEnderecoAtual ?? null;
        }

        const payloadEndereco = {
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            cep: cepFormatado
        };

        if (idEnderecoAtual) {
            const { data, error } = await db
                .from('endereco')
                .update(payloadEndereco)
                .eq('id_endereco', idEnderecoAtual)
                .select()
                .maybeSingle();

            if (error) throw error;
            return data?.id_endereco ?? idEnderecoAtual;
        }

        const { data, error } = await db
            .from('endereco')
            .insert(payloadEndereco)
            .select()
            .single();

        if (error) throw error;
        return data.id_endereco;
    }

    static async sincronizarTelefone(idUsuario, tipoTelefone, valorTelefone, ddi = '55') {
        const db = obterDb();
        const parsed = separarTelefone(valorTelefone, ddi);
        if (!parsed) return;

        const tipoLimpo = String(tipoTelefone || 'celular').trim().slice(0, 20);

        const { data: existentes, error: buscaErr } = await db
            .from('usuario_telefone')
            .select('id_usuario, id_telefone, tipo_telefone')
            .eq('id_usuario', idUsuario)
            .eq('tipo_telefone', tipoLimpo)
            .limit(1);

        if (buscaErr) throw buscaErr;

        const existente = existentes?.[0];
        if (existente?.id_telefone) {
            const { error: updErr } = await db
                .from('telefone')
                .update({
                    ddi: parsed.ddi,
                    ddd: parsed.ddd,
                    numero: parsed.numero
                })
                .eq('id_telefone', existente.id_telefone);

            if (updErr) throw updErr;
            return;
        }

        const { data: novoTel, error: insTelErr } = await db
            .from('telefone')
            .insert({
                ddi: parsed.ddi,
                ddd: parsed.ddd,
                numero: parsed.numero
            })
            .select()
            .single();

        if (insTelErr) throw insTelErr;

        const { error: insVincErr } = await db
            .from('usuario_telefone')
            .insert({
                id_usuario: idUsuario,
                id_telefone: novoTel.id_telefone,
                tipo_telefone: tipoLimpo
            });

        if (insVincErr) throw insVincErr;
    }

    static async salvarDadosPessoais(idUsuario, { dadosPessoais = {}, endereco = {} } = {}) {
        const atual = await CandidatoModel.buscarPorIdUsuario(idUsuario);

        const idEndereco = await this.salvarEndereco(
            atual?.id_endereco ?? null,
            endereco
        );

        const nome = dadosPessoais.nome !== undefined
            ? String(dadosPessoais.nome || '').trim().slice(0, 150)
            : atual?.nome;

        const cpf = dadosPessoais.cpf !== undefined
            ? limparDigitos(dadosPessoais.cpf).slice(0, 14)
            : atual?.cpf;

        const dataNascimento = dadosPessoais.data_nascimento !== undefined
            ? normalizarDataIso(dadosPessoais.data_nascimento)
            : atual?.data_nascimento;

        if (!nome || !cpf || !dataNascimento) {
            const erroValidacao = new Error('Nome, CPF e data de nascimento são obrigatórios.');
            erroValidacao.statusCode = 400;
            throw erroValidacao;
        }

        const linkedin = textoOuNulo(dadosPessoais.linkedin, 255);
        const urlPortfolio = textoOuNulo(dadosPessoais.url_portfolio, 255);

        const payloadCandidato = {
            nome,
            cpf,
            data_nascimento: dataNascimento,
            id_endereco: idEndereco,
            ...(linkedin !== undefined ? { linkedin } : {}),
            ...(urlPortfolio !== undefined ? { url_portfolio: urlPortfolio } : {})
        };

        let candidatoSalvo;
        if (atual) {
            candidatoSalvo = await CandidatoModel.atualizarPorIdUsuario(idUsuario, payloadCandidato);
        } else {
            candidatoSalvo = await CandidatoModel.criar({
                id_usuario: idUsuario,
                ...payloadCandidato
            });
        }

        if (dadosPessoais.celular) {
            await this.sincronizarTelefone(idUsuario, 'celular', dadosPessoais.celular, dadosPessoais.ddi);
        }
        if (dadosPessoais.telefone) {
            await this.sincronizarTelefone(idUsuario, 'fixo', dadosPessoais.telefone, dadosPessoais.ddi);
        }

        const completo = await this.obterPerfilCompleto(idUsuario);
        return completo.candidato || candidatoSalvo;
    }
}

export default CandidatoPerfilModel;
