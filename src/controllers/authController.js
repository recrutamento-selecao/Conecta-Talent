import conn from "../config/database.js";
import { criarRecrutador } from '../models/recrutadorModel.js';

class Authcontroller {
    async cadastrar(req, res) {
        try {
            const { nome, email, senha, tipo, cargo, id_empresa } = req.body;

            if (!nome || !email || !senha) {
                return res.status(400).json({
                    erro: "Preencha todos os campos obrigatórios"
                });
            }

            if (tipo === 'recrutador' && (!cargo || !cargo.trim() || !id_empresa)) {
                return res.status(400).json({
                    erro: "Cargo e empresa são obrigatórios para recrutador"
                });
            }

            const { data, error } = await conn.auth.signUp({
                email,
                password: senha,
                options: {
                    data: {
                        display_name: nome.trim(),
                        ...(tipo ? { tipo } : {})
                    }
                }
            });

            if (error) {
                return res.status(400).json({
                    erro: error.message
                });
            }

            if (!data?.user?.id) {
                return res.status(500).json({
                    erro: "Usuário criado no Auth sem ID retornado."
                });
            }

            let recrutador = null;

            if (tipo === 'recrutador') {
                recrutador = await criarRecrutador({
                    cargo: cargo.trim(),
                    id_usuario: data.user.id,
                    id_empresa
                });
            }

            return res.status(201).json({
                mensagem: "Cadastro feito com sucesso!",
                usuario: data.user,
                recrutador,
                requerConfirmacao: !data.session
            });

        } catch (erro) {
            if (erro.code === '23505') {
                return res.status(409).json({
                    erro: "Este usuário já possui cadastro como recrutador."
                });
            }

            if (erro.code === '23503') {
                return res.status(400).json({
                    erro: "Vínculo inválido: verifique usuário (public.usuario) e empresa (id_empresa)."
                });
            }

            return res.status(500).json({
                erro: `Falha ao cadastrar: ${erro.message}`
            });
        }
    }

    async login(req, res) {
        try {
            const { email, senha, perfil } = req.body;

            if (!email || !senha) {
                return res.status(400).json({
                    erro: "Informe o e-mail e a senha."
                });
            }

            const { data, error } = await conn.auth.signInWithPassword({
                email: String(email).trim(),
                password: senha
            });

            if (error) {
                console.error("Supabase signInWithPassword error:", error);
                return res.status(401).json({
                    erro: "E-mail ou senha inválidos.",
                    detalhe: error.message
                });
            }

            if (!data?.session) {
                return res.status(401).json({
                    erro: "Sessão não iniciada. Verifique se o e-mail foi confirmado."
                });
            }

            const tipoUsuario = data.user?.user_metadata?.tipo;
            if (
                perfil &&
                tipoUsuario &&
                String(tipoUsuario).toLowerCase() !== String(perfil).toLowerCase()
            ) {
                return res.status(403).json({
                    erro: `Esta conta não está cadastrada como ${perfil}.`
                });
            }

            const sessaoFormatada = {
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token,
                expires_at: data.session.expires_at
            };

            return res.status(200).json({
                mensagem: "Login realizado com sucesso!",
                usuario: data.user,
                token: data.session.access_token,
                session: sessaoFormatada,
                sessao: sessaoFormatada
            });

        } catch (erro) {
            console.error("Erro ao realizar login:", erro);

            return res.status(500).json({
                erro: "Falha interna ao realizar login."
            });
        }
    }
}

export default new Authcontroller();