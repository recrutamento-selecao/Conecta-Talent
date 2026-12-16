import { supabase, supabaseAdmin } from '../config/supabase.js';

function getDbClient() {
    return supabaseAdmin || supabase;
}

function formatarTipo(perfilBruto = '') {
    const mapa = {
        candidato: 'Candidato',
        recrutador: 'Recrutador',
        empresa: 'Empresa',
        administrador: 'Administrador',
        adm: 'Administrador'
    };
    const chave = String(perfilBruto).trim().toLowerCase();
    return mapa[chave] || 'Candidato';
}

function resolverStatus(usuarioBanco = {}, authUser = null) {
    if (authUser?.banned_until && new Date(authUser.banned_until) > new Date()) {
        return 'Bloqueado';
    }
    if (usuarioBanco.ativo === false) {
        return 'Inativo';
    }
    return 'Ativo';
}

const UsuarioAdminController = {
    async listar(req, res) {
        try {
            const db = getDbClient();

            const { data: usuariosBanco, error: erroUsuarios } = await db
                .from('usuario')
                .select('id_usuario, perfil_usuario, data_registro, ativo')
                .order('data_registro', { ascending: false });

            if (erroUsuarios) {
                console.error('Erro ao listar usuários:', erroUsuarios);
                return res.status(500).json({ erro: 'Erro ao buscar usuários.' });
            }

            const [
                { data: empresas },
                { data: recrutadores },
                { data: candidatos },
                { data: administradores }
            ] = await Promise.all([
                db.from('empresa').select('*'),
                db.from('recrutador').select('*'),
                db.from('candidato').select('*'),
                db.from('administrador').select('*')
            ]);

            let authUsersMap = new Map();
            if (supabaseAdmin?.auth?.admin?.listUsers) {
                const { data: authList, error: erroAuthList } =
                    await supabaseAdmin.auth.admin.listUsers({
                        page: 1,
                        perPage: 1000
                    });

                if (!erroAuthList && Array.isArray(authList?.users)) {
                    authUsersMap = new Map(authList.users.map((u) => [u.id, u]));
                }
            }

            const empresaPorUsuario = new Map(
                (empresas || []).map((e) => [String(e.id_usuario), e])
            );
            const empresaPorId = new Map(
                (empresas || []).map((e) => [String(e.id_empresa), e])
            );
            const recrutadorPorUsuario = new Map(
                (recrutadores || []).map((r) => [String(r.id_usuario), r])
            );
            const candidatoPorUsuario = new Map(
                (candidatos || []).map((c) => [String(c.id_usuario), c])
            );
            const adminPorUsuario = new Map(
                (administradores || []).map((a) => [String(a.id_usuario), a])
            );

            const usuarios = (usuariosBanco || []).map((u) => {
                const uid = String(u.id_usuario);
                const authUser = authUsersMap.get(uid) || null;
                const empDireta = empresaPorUsuario.get(uid) || null;
                const rec = recrutadorPorUsuario.get(uid) || null;
                const cand = candidatoPorUsuario.get(uid) || null;
                const adm = adminPorUsuario.get(uid) || null;

                const empVinculada =
                    empDireta ||
                    (rec?.id_empresa ? empresaPorId.get(String(rec.id_empresa)) : null) ||
                    null;

                const nome =
                    empDireta?.nome_fantasia ||
                    empDireta?.razao_social ||
                    rec?.nome ||
                    cand?.nome ||
                    adm?.nome ||
                    authUser?.user_metadata?.full_name ||
                    authUser?.user_metadata?.name ||
                    authUser?.user_metadata?.nome_completo ||
                    authUser?.user_metadata?.nome ||
                    authUser?.email ||
                    'Usuário';

                const email = authUser?.email || '';
                const tipo = formatarTipo(u.perfil_usuario);
                const status = resolverStatus(u, authUser);

                return {
                    id: u.id_usuario,
                    nome,
                    email,
                    tipo,
                    empresa: empVinculada?.nome_fantasia || empVinculada?.razao_social || null,
                    status,
                    dataCadastro: u.data_registro || authUser?.created_at || '',
                    ultimoAcesso: authUser?.last_sign_in_at || null,
                    cnpj: empDireta?.cnpj || null,
                    telefone:
                        empDireta?.telefone ||
                        rec?.telefone ||
                        cand?.telefone ||
                        null,
                    plano: null,
                    historico: [
                        ...(authUser?.last_sign_in_at
                            ? [
                                  {
                                      data: authUser.last_sign_in_at,
                                      acao: 'Último acesso registrado'
                                  }
                              ]
                            : []),
                        ...(u.data_registro
                            ? [
                                  {
                                      data: u.data_registro,
                                      acao: `Conta criada (${tipo})`
                                  }
                              ]
                            : [])
                    ]
                };
            });

            const resumo = {
                totalUsuarios: usuarios.length,
                totalEmpresas: usuarios.filter((u) => u.tipo === 'Empresa').length,
                totalRecrutadores: usuarios.filter((u) => u.tipo === 'Recrutador').length,
                totalCandidatos: usuarios.filter((u) => u.tipo === 'Candidato').length
            };

            return res.status(200).json({ usuarios, resumo });
        } catch (err) {
            console.error('Erro interno em UsuarioAdminController.listar:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    },

    async bloquear(req, res) {
        try {
            const { id } = req.params;
            const { motivo, observacoes } = req.body || {};

            if (!id) {
                return res.status(400).json({ erro: 'ID do usuário é obrigatório.' });
            }

            if (!motivo) {
                return res.status(400).json({ erro: 'Motivo do bloqueio é obrigatório.' });
            }

            const db = getDbClient();

            const { data: atualizado, error } = await db
                .from('usuario')
                .update({ ativo: false })
                .eq('id_usuario', id)
                .select('id_usuario, perfil_usuario, data_registro, ativo')
                .single();

            if (error || !atualizado) {
                console.error('Erro ao bloquear usuário:', error);
                return res.status(404).json({ erro: 'Usuário não encontrado para bloqueio.' });
            }

            if (supabaseAdmin?.auth?.admin?.updateUserById) {
                const { error: erroBan } = await supabaseAdmin.auth.admin.updateUserById(id, {
                    ban_duration: '876000h'
                });

                if (erroBan) {
                    console.error('Erro ao aplicar ban no Supabase Auth:', erroBan);
                }
            }

            return res.status(200).json({
                mensagem: 'Usuário bloqueado com sucesso.',
                usuario: atualizado,
                motivo,
                observacoes: observacoes || null
            });
        } catch (err) {
            console.error('Erro interno em UsuarioAdminController.bloquear:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    },

    async excluir(req, res) {
        try {
            const { id } = req.params;
            const { motivo } = req.body || {};

            if (!id) {
                return res.status(400).json({ erro: 'ID do usuário é obrigatório.' });
            }

            const db = getDbClient();

            if (supabaseAdmin?.auth?.admin?.deleteUser) {
                const { error: erroAuthDelete } = await supabaseAdmin.auth.admin.deleteUser(id);

                if (erroAuthDelete) {
                    console.error('Erro ao excluir usuário no Supabase Auth:', erroAuthDelete);
                    return res.status(400).json({
                        erro: erroAuthDelete.message || 'Não foi possível excluir o usuário.'
                    });
                }
            } else {
                const { error: erroDelete } = await db
                    .from('usuario')
                    .delete()
                    .eq('id_usuario', id);

                if (erroDelete) {
                    console.error('Erro ao excluir usuário na tabela usuario:', erroDelete);
                    return res.status(400).json({
                        erro: erroDelete.message || 'Não foi possível excluir o usuário.'
                    });
                }
            }

            return res.status(200).json({
                mensagem: 'Usuário excluído com sucesso.',
                id,
                motivo: motivo || null
            });
        } catch (err) {
            console.error('Erro interno em UsuarioAdminController.excluir:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }
    }
};

export default UsuarioAdminController;