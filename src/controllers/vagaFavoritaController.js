import { supabase, supabaseAdmin } from '../config/supabase.js';

function obterDbClient() {
    return supabaseAdmin || supabase;
}

function obterUsuarioDaRequisicao(req) {
    return req.usuario || req.user || {};
}

async function resolverIdCandidato(req) {
    const db = obterDbClient();
    const user = obterUsuarioDaRequisicao(req);

    if (user.id_candidato) {
        return Number(user.id_candidato);
    }

    const idUsuarioAuth = user.id_usuario || user.id || null;

    if (idUsuarioAuth) {
        const { data: candidatoPorId, error: erroPorId } = await db
            .from('candidato')
            .select('id_candidato')
            .eq('id_usuario', idUsuarioAuth)
            .maybeSingle();

        if (erroPorId) {
            throw erroPorId;
        }

        if (candidatoPorId?.id_candidato) {
            return Number(candidatoPorId.id_candidato);
        }
    }

    if (user.email) {
        const { data: usuarioBanco, error: erroUsuario } = await db
            .from('usuario')
            .select('id_usuario')
            .eq('email', user.email.trim())
            .maybeSingle();

        if (erroUsuario) {
            throw erroUsuario;
        }

        if (usuarioBanco?.id_usuario) {
            const { data: candidatoPorEmail, error: erroCandidato } = await db
                .from('candidato')
                .select('id_candidato')
                .eq('id_usuario', usuarioBanco.id_usuario)
                .maybeSingle();

            if (erroCandidato) {
                throw erroCandidato;
            }

            if (candidatoPorEmail?.id_candidato) {
                return Number(candidatoPorEmail.id_candidato);
            }
        }
    }

    return null;
}

const VagaFavoritaController = {
    async listar(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o utilizador autenticado.'
                });
            }

            const db = obterDbClient();
            const { data, error } = await db
                .from('vaga_favorita')
                .select(`
                    id_favorito,
                    data_salvamento,
                    id_candidato,
                    id_vaga,
                    vaga:id_vaga (*)
                `)
                .eq('id_candidato', idCandidato)
                .order('data_salvamento', { ascending: false });

            if (error) {
                console.error('Erro ao listar vagas favoritas:', error);
                return res.status(500).json({ erro: 'Erro ao carregar vagas favoritas.' });
            }

            const favoritos = data || [];
            const ids = favoritos.map((item) => Number(item.id_vaga));
            const vagas = favoritos.map((item) => item.vaga).filter(Boolean);

            return res.status(200).json({
                favoritos,
                ids,
                vagas
            });
        } catch (err) {
            console.error('Erro interno ao listar vagas favoritas:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    },

    async alternar(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o utilizador autenticado.'
                });
            }

            const idVaga = Number(
                req.body?.id_vaga ??
                req.body?.idVaga ??
                req.params?.idVaga
            );

            if (!idVaga || Number.isNaN(idVaga)) {
                return res.status(400).json({ erro: 'O campo id_vaga é obrigatório e deve ser numérico.' });
            }

            const db = obterDbClient();

            const { data: vagaExiste, error: erroVaga } = await db
                .from('vaga')
                .select('id_vaga')
                .eq('id_vaga', idVaga)
                .maybeSingle();

            if (erroVaga) {
                console.error('Erro ao verificar vaga:', erroVaga);
                return res.status(500).json({ erro: 'Erro ao validar a vaga.' });
            }

            if (!vagaExiste) {
                return res.status(404).json({ erro: 'Vaga não encontrada.' });
            }

            const { data: favoritoExistente, error: erroBusca } = await db
                .from('vaga_favorita')
                .select('id_favorito')
                .eq('id_candidato', idCandidato)
                .eq('id_vaga', idVaga)
                .maybeSingle();

            if (erroBusca) {
                console.error('Erro ao consultar favorito existente:', erroBusca);
                return res.status(500).json({ erro: 'Erro ao verificar favorito.' });
            }

            if (favoritoExistente?.id_favorito) {
                const { error: erroDelete } = await db
                    .from('vaga_favorita')
                    .delete()
                    .eq('id_favorito', favoritoExistente.id_favorito)
                    .eq('id_candidato', idCandidato);

                if (erroDelete) {
                    console.error('Erro ao remover vaga favorita:', erroDelete);
                    return res.status(500).json({ erro: 'Erro ao remover vaga dos favoritos.' });
                }

                return res.status(200).json({
                    favoritada: false,
                    id_vaga: idVaga,
                    mensagem: 'Vaga removida dos favoritos.'
                });
            }

            const { data: inserida, error: erroInsert } = await db
                .from('vaga_favorita')
                .insert({
                    id_candidato: idCandidato,
                    id_vaga: idVaga
                })
                .select()
                .single();

            if (erroInsert) {
                console.error('Erro ao inserir vaga favorita:', erroInsert);
                return res.status(500).json({ erro: 'Erro ao favoritar vaga.' });
            }

            return res.status(201).json({
                favoritada: true,
                id_vaga: idVaga,
                favorito: inserida,
                mensagem: 'Vaga adicionada aos favoritos.'
            });
        } catch (err) {
            console.error('Erro interno ao alternar vaga favorita:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    },

    async remover(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o utilizador autenticado.'
                });
            }

            const idVaga = Number(req.params?.idVaga);
            if (!idVaga || Number.isNaN(idVaga)) {
                return res.status(400).json({ erro: 'Informe um idVaga válido.' });
            }

            const db = obterDbClient();
            const { error } = await db
                .from('vaga_favorita')
                .delete()
                .eq('id_candidato', idCandidato)
                .eq('id_vaga', idVaga);

            if (error) {
                console.error('Erro ao excluir vaga favorita:', error);
                return res.status(500).json({ erro: 'Erro ao remover vaga favorita.' });
            }

            return res.status(200).json({
                favoritada: false,
                id_vaga: idVaga,
                mensagem: 'Vaga removida dos favoritos.'
            });
        } catch (err) {
            console.error('Erro interno ao remover vaga favorita:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    }
};

export default VagaFavoritaController;