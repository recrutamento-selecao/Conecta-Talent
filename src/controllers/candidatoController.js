import CandidatoService from '../services/candidatoService.js';

class CandidatoController {
    static async obterPerfil(req, res) {
        try {
            const dados = await CandidatoService.obterPerfil(req.supabase, req.usuario);
            const emailUsuario = req.usuario?.email || '';

            if (dados && typeof dados === 'object') {
                return res.json({
                    ...dados,
                    email: dados.email || dados.perfil?.email || dados.candidato?.email || emailUsuario,
                    dadosPessoais: dados.dadosPessoais
                        ? {
                            ...dados.dadosPessoais,
                            email: dados.dadosPessoais.email || emailUsuario
                        }
                        : undefined
                });
            }

            return res.json({ email: emailUsuario });
        } catch (erro) {
            console.error('Erro ao consultar perfil do candidato:', erro);
            return res.status(500).json({
                erro: erro?.message || 'Não foi possível consultar o perfil.'
            });
        }
    }

    static async atualizarPerfil(req, res) {
        try {
            const perfil = await CandidatoService.salvarPerfil(req.supabase, req.usuario, req.body);
            return res.json({
                mensagem: 'Perfil salvo com sucesso.',
                perfil
            });
        } catch (erro) {
            console.error('Erro ao salvar perfil do candidato:', erro);
            return res.status(400).json({
                erro: erro?.message || 'Não foi possível salvar o perfil. Verifique os dados.'
            });
        }
    }
}

export default CandidatoController;