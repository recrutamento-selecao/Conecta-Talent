import CandidatoHabilidadeModel from '../models/candidatoHabilidadeModel.js';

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

class CandidatoHabilidadeController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const habilidades = await CandidatoHabilidadeModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ habilidades });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao listar habilidades.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const habilidade = await CandidatoHabilidadeModel.criarParaUsuario(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Habilidade cadastrada com sucesso.',
                habilidade
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao cadastrar habilidade.'
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const habilidade = await CandidatoHabilidadeModel.atualizarParaUsuario(
                idUsuario,
                req.params.id,
                req.body || {}
            );

            return res.status(200).json({
                mensagem: 'Habilidade atualizada com sucesso.',
                habilidade
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao atualizar habilidade.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const removida = await CandidatoHabilidadeModel.removerParaUsuario(idUsuario, req.params.id);
            return res.status(200).json({
                mensagem: 'Habilidade removida com sucesso.',
                habilidade: removida
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover habilidade.'
            });
        }
    }
}

export default CandidatoHabilidadeController;