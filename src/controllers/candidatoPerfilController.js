import CandidatoPerfilModel from '../models/candidatoPerfilModel.js';

function extrairIdUsuario(req) {
    return (
        req.usuario?.id_usuario ||
        req.usuario?.id ||
        req.usuario?.sub ||
        req.user?.id_usuario ||
        req.user?.id ||
        null
    );
}

function mapearErroBanco(err) {
    if (err?.statusCode) {
        return { status: err.statusCode, mensagem: err.message };
    }

    const codigo = String(err?.code || '');
    const detalhe = String(err?.details || err?.message || '').toLowerCase();

    if (codigo === '23505' || detalhe.includes('candidato_cpf_key')) {
        return {
            status: 409,
            mensagem: 'Este CPF já está cadastrado em outra conta.'
        };
    }

    if (codigo === '23502') {
        return {
            status: 400,
            mensagem: 'Existem campos obrigatórios não preenchidos.'
        };
    }

    if (codigo === '22001') {
        return {
            status: 400,
            mensagem: 'Um dos campos excedeu o limite máximo de caracteres.'
        };
    }

    if (codigo === '23503') {
        return {
            status: 400,
            mensagem: 'Vínculo de usuário inválido para o perfil.'
        };
    }

    return {
        status: 500,
        mensagem: err?.message || 'Erro interno ao processar dados do candidato.'
    };
}

class CandidatoPerfilController {
    static async obterPerfil(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const perfil = await CandidatoPerfilModel.obterPerfilCompleto(idUsuario);

            return res.status(200).json({
                id_usuario: idUsuario,
                email: req.usuario?.email || req.user?.email || '',
                candidato: perfil.candidato,
                metadata: req.usuario?.user_metadata || {}
            });
        } catch (err) {
            console.error('Erro em CandidatoPerfilController.obterPerfil:', err);
            const { status, mensagem } = mapearErroBanco(err);
            return res.status(status).json({ erro: mensagem });
        }
    }

    static async salvarDadosPessoais(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const { dadosPessoais = {}, endereco = {} } = req.body || {};
            const candidatoAtualizado = await CandidatoPerfilModel.salvarDadosPessoais(idUsuario, {
                dadosPessoais,
                endereco
            });

            return res.status(200).json({
                mensagem: 'Dados pessoais salvos com sucesso.',
                id_usuario: idUsuario,
                candidato: candidatoAtualizado
            });
        } catch (err) {
            console.error('Erro em CandidatoPerfilController.salvarDadosPessoais:', err);
            const { status, mensagem } = mapearErroBanco(err);
            return res.status(status).json({ erro: mensagem });
        }
    }
}

export default CandidatoPerfilController;