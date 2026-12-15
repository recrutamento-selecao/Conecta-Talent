import CandidatoFormacaoModel from '../models/candidatoFormacaoModel.js';

function extrairIdUsuario(req) {
    return (
        req.usuario?.id_usuario ||
        req.usuario?.id ||
        req.user?.id_usuario ||
        req.user?.id ||
        req.idUsuario ||
        null
    );
}

class CandidatoFormacaoController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const formacoes = await CandidatoFormacaoModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ formacoes });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao listar formações acadêmicas.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const formacao = await CandidatoFormacaoModel.criarParaUsuario(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Formação cadastrada com sucesso.',
                formacao
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao cadastrar formação acadêmica.'
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const formacao = await CandidatoFormacaoModel.atualizarParaUsuario(
                idUsuario,
                req.params.id,
                req.body || {}
            );

            return res.status(200).json({
                mensagem: 'Formação atualizada com sucesso.',
                formacao
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao atualizar formação acadêmica.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const removida = await CandidatoFormacaoModel.removerParaUsuario(idUsuario, req.params.id);
            return res.status(200).json({
                mensagem: 'Formação removida com sucesso.',
                formacao: removida
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover formação acadêmica.'
            });
        }
    }
}

export default CandidatoFormacaoController;