import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { supabase, supabaseAdmin } from './src/config/supabase.js';
import authRoutes from './src/routes/authRoutes.js';
import recrutadorRoutes from './src/routes/recrutadorRoutes.js';
import vagaRoutes from './src/routes/vagaRoutes.js';
import vagaFavoritaRoutes from './src/routes/vagaFavoritaRoutes.js';
import candidaturaRoutes from './src/routes/candidaturaRoutes.js';
import curriculoRoutes from './src/routes/curriculoRoutes.js';
import candidatoPerfilRoutes from './src/routes/candidatoPerfilRoutes.js';
import candidatoFormacaoRoutes from './src/routes/candidatoFormacaoRoutes.js';
import candidatoExperienciaRoutes from './src/routes/candidatoExperienciaRoutes.js';
import candidatoCertificadoRoutes from './src/routes/candidatoCertificadoRoutes.js';
import candidatoIdiomaRoutes from './src/routes/candidatoIdiomaRoutes.js';
import candidatoHabilidadeRoutes from './src/routes/candidatoHabilidadeRoutes.js';
import candidatoDiversidadeRoutes from './src/routes/candidatoDiversidadeRoutes.js';
import unidadeRoutes from './src/routes/unidadeRoutes.js';
import usuarioAdminRoutes from './src/routes/usuarioAdminRoutes.js';
import planoAdminRoutes from './src/routes/planoAdminRoutes.js';
import assinaturaAdminRoutes from './src/routes/assinaturaAdminRoutes.js';
import AuthMiddleware from './src/middlewares/authMiddleware.js';
import EmpresaMiddleware from './src/middlewares/empresaMiddleware.js';
import AuthController from './src/controllers/authController.js';
import EmpresaController from './src/controllers/empresaController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) {
    console.error('Erro: SUPABASE_URL ou SUPABASE_PUBLISHABLE_KEY não definidos no .env.');
    process.exit(1);
}

app.use(express.json({ limit: '10mb' }));

// --- CONFIGURAÇÃO DE FICHEIROS ESTÁTICOS ---
app.use(express.static(path.join(__dirname, 'src', 'view')));
app.use('/view', express.static(path.join(__dirname, 'src', 'view')));
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
app.use('/src', express.static(path.join(__dirname, 'src')));

// --- ROTA RAIZ ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'view', 'index.html'));
});

// --- ROTA DE REDEFINIÇÃO DE SENHA ---
app.get('/redefinir-senha', (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'view', 'index.html'));
});

// --- ROTA DE CONFIGURAÇÃO DO SUPABASE ---
app.get('/api/supabase-config', (req, res) => {
    res.json({
        supabaseUrl: process.env.SUPABASE_URL,
        supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY
    });
});

// --- ROTA DE LOGIN COM E-MAIL E SENHA ---
app.post('/autenticacao/login', async (req, res) => {
    const { email, senha, perfil } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
    }

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: senha
        });

        if (error) {
            return res.status(401).json({ erro: error.message });
        }

        let usuarioAuth = data.user;
        if (supabaseAdmin && data.user?.id) {
            const { data: adminUserData } = await supabaseAdmin.auth.admin.getUserById(data.user.id);
            if (adminUserData?.user) {
                usuarioAuth = adminUserData.user;
            }
        }

        const dbClient = supabaseAdmin || supabase;
        const { data: dadosUsuarioBanco, error: erroUsuarioBanco } = await dbClient
            .from('usuario')
            .select('id_usuario, perfil_usuario, ativo')
            .eq('id_usuario', usuarioAuth.id)
            .single();

        if (erroUsuarioBanco || !dadosUsuarioBanco) {
            return res.status(403).json({
                erro: 'Perfil de utilizador não encontrado na tabela usuario.'
            });
        }

        if (dadosUsuarioBanco.ativo === false) {
            return res.status(403).json({
                erro: 'Utilizador inativo. Entre em contacto com o suporte.'
            });
        }

        const perfilFinal =
            String(dadosUsuarioBanco.perfil_usuario || '').trim().toLowerCase() ||
            String(perfil || '').trim().toLowerCase() ||
            'candidato';

        const usuario = {
            ...usuarioAuth,
            perfil: perfilFinal,
            perfil_usuario: dadosUsuarioBanco.perfil_usuario
        };

        return res.status(200).json({
            mensagem: 'Login realizado com sucesso!',
            token: data.session?.access_token,
            session: data.session,
            perfil_usuario: dadosUsuarioBanco.perfil_usuario,
            user: usuario,
            usuario
        });
    } catch (err) {
        console.error('Erro interno no servidor ao fazer login:', err);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// --- ROTA PARA OBTER DADOS DO USUÁRIO LOGADO ---
app.get('/autenticacao/me', AuthMiddleware.validarToken, async (req, res) => {
    try {
        const tokenUsuario = req.usuario || req.user || {};
        const idUsuario = tokenUsuario.id_usuario || tokenUsuario.id || null;

        if (!idUsuario) {
            return res.status(401).json({ erro: 'Usuário não autenticado.' });
        }

        const dbClient = supabaseAdmin || supabase;

        const { data: usuarioBanco, error: erroUsuario } = await dbClient
            .from('usuario')
            .select('id_usuario, perfil_usuario, ativo')
            .eq('id_usuario', idUsuario)
            .maybeSingle();

        if (erroUsuario) {
            console.error('Erro ao buscar usuário em /autenticacao/me:', erroUsuario);
            return res.status(500).json({ erro: 'Erro ao consultar dados do usuário.' });
        }

        let authUser = tokenUsuario;
        if (supabaseAdmin) {
            const { data: adminUserData } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
            if (adminUserData?.user) {
                authUser = adminUserData.user;
            }
        }

        const [
            { data: candidatoBanco },
            { data: empresaBanco },
            { data: recrutadorBanco },
            { data: adminBanco }
        ] = await Promise.all([
            dbClient.from('candidato').select('id_candidato, nome, id_usuario').eq('id_usuario', idUsuario).maybeSingle(),
            dbClient.from('empresa').select('id_empresa, razao_social, nome_fantasia, id_usuario').eq('id_usuario', idUsuario).maybeSingle(),
            dbClient.from('recrutador').select('id_recrutador, nome, id_usuario').eq('id_usuario', idUsuario).maybeSingle(),
            dbClient.from('administrador').select('id_administrador, nome, id_usuario').eq('id_usuario', idUsuario).maybeSingle()
        ]);

        const nomeFinal =
            candidatoBanco?.nome ||
            recrutadorBanco?.nome ||
            adminBanco?.nome ||
            empresaBanco?.nome_fantasia ||
            empresaBanco?.razao_social ||
            authUser?.user_metadata?.full_name ||
            authUser?.user_metadata?.name ||
            authUser?.user_metadata?.nome_completo ||
            authUser?.user_metadata?.nome ||
            authUser?.email ||
            'Usuário';

        const perfilFinal =
            usuarioBanco?.perfil_usuario ||
            tokenUsuario.perfil_usuario ||
            tokenUsuario.perfil ||
            'candidato';

        const emailFinal = authUser?.email || tokenUsuario.email || '';

        const usuario = {
            id_usuario: idUsuario,
            id: idUsuario,
            id_candidato: candidatoBanco?.id_candidato ?? null,
            id_empresa: empresaBanco?.id_empresa ?? null,
            id_recrutador: recrutadorBanco?.id_recrutador ?? null,
            id_administrador: adminBanco?.id_administrador ?? null,
            nome: nomeFinal,
            nome_completo: nomeFinal,
            email: emailFinal,
            perfil: String(perfilFinal).trim().toLowerCase(),
            perfil_usuario: perfilFinal
        };

        return res.status(200).json({ usuario, user: usuario });
    } catch (err) {
        console.error('Erro interno em /autenticacao/me:', err);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// --- ROTA DE LOGIN SOCIAL (OAUTH) ---
app.post('/autenticacao/oauth', async (req, res) => {
    const { provider, redirectTo } = req.body;

    if (!provider) {
        return res.status(400).json({ erro: 'O provedor OAuth é obrigatório.' });
    }

    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo
            }
        });

        if (error) {
            return res.status(400).json({ erro: error.message });
        }

        return res.status(200).json({ url: data.url });
    } catch (err) {
        console.error('Erro interno no servidor ao iniciar OAuth:', err);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// --- ROTA PARA SOLICITAR LINK DE RECUPERAÇÃO DE SENHA ---
app.post('/autenticacao/esqueci-senha', async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ erro: 'Informe o e-mail cadastrado.' });
    }

    try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `http://localhost:${PORT}/redefinir-senha`
        });

        if (error) {
            return res.status(400).json({ erro: error.message });
        }

        return res.status(200).json({
            mensagem: 'Link de redefinição enviado! Verifique a sua caixa de entrada e spam.'
        });
    } catch (err) {
        console.error('Erro interno ao enviar recuperação de senha:', err);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// --- ROTA PARA REDEFINIR SENHA VIA TOKEN DE RECUPERAÇÃO ---
app.post('/autenticacao/redefinir-senha', async (req, res) => {
    const { access_token, refresh_token, novaSenha } = req.body;

    if (!access_token || !novaSenha) {
        return res.status(400).json({ erro: 'Token de recuperação e nova senha são obrigatórios.' });
    }

    if (novaSenha.length < 6) {
        return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    try {
        if (supabaseAdmin) {
            const { data: userData, error: userError } = await supabase.auth.getUser(access_token);
            if (userError || !userData?.user) {
                return res.status(401).json({ erro: 'Token inválido ou expirado. Solicite um novo link.' });
            }

            const { error } = await supabaseAdmin.auth.admin.updateUserById(userData.user.id, {
                password: novaSenha
            });

            if (error) {
                return res.status(400).json({ erro: error.message });
            }

            return res.status(200).json({ mensagem: 'Senha redefinida com sucesso!' });
        }

        const supabaseUser = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_PUBLISHABLE_KEY,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${access_token}`
                    }
                }
            }
        );

        if (refresh_token) {
            await supabaseUser.auth.setSession({ access_token, refresh_token });
        }

        const { error } = await supabaseUser.auth.updateUser({
            password: novaSenha
        });

        if (error) {
            return res.status(400).json({ erro: error.message });
        }

        return res.status(200).json({ mensagem: 'Senha redefinida com sucesso!' });
    } catch (err) {
        console.error('Erro interno ao redefinir senha:', err);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// --- ROTAS DE CADASTRO E AUTENTICAÇÃO ---
app.use('/autenticacao', authRoutes);

// --- ROTAS PROTEGIDAS DE ADMINISTRAÇÃO (APENAS ADMINISTRADOR) ---
app.use('/usuarios', usuarioAdminRoutes);
app.use('/planos-admin', planoAdminRoutes);
app.use('/assinaturas-admin', assinaturaAdminRoutes);

// --- ROTAS PROTEGIDAS DE RECRUTADORES ---
app.use('/recrutadores', recrutadorRoutes);

// --- ROTAS PROTEGIDAS DE VAGAS E FAVORITAS ---
app.use('/vagas', vagaFavoritaRoutes);
app.use('/vagas', vagaRoutes);

// --- ROTAS PROTEGIDAS DE CANDIDATURAS ---
app.use('/candidaturas', candidaturaRoutes);

// --- ROTAS PROTEGIDAS DE CURRÍCULO ---
app.use('/curriculos', curriculoRoutes);

// --- ROTAS PROTEGIDAS DE PERFIL, FORMAÇÃO, EXPERIÊNCIA, CERTIFICADOS, IDIOMAS, HABILIDADES E DIVERSIDADE DO CANDIDATO ---
app.use('/candidato/perfil', candidatoPerfilRoutes);
app.use(candidatoFormacaoRoutes);
app.use(candidatoExperienciaRoutes);
app.use(candidatoCertificadoRoutes);
app.use(candidatoIdiomaRoutes);
app.use(candidatoHabilidadeRoutes);
app.use(candidatoDiversidadeRoutes);

// --- ROTAS PROTEGIDAS DE UNIDADES / FILIAIS ---
app.use('/adicionar/filial', unidadeRoutes);
app.use('/unidades', unidadeRoutes);

// --- ROTA PROTEGIDA PARA ALTERAR SENHA DO UTILIZADOR LOGADO ---
app.put(
    '/autenticacao/alterar-senha',
    AuthMiddleware.validarToken,
    AuthController.alterarSenha
);

// --- ROTAS PROTEGIDAS DA EMPRESA (MEUS DADOS) ---
app.get(
    '/empresa/meus-dados',
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.obterMeusDados
);

app.put(
    '/empresa/meus-dados',
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.atualizarMeusDados
);

// --- ROTA DE BACKEND PARA ENVIAR/DISPARAR O OTP POR E-MAIL ---
app.post('/api/auth/send-otp', async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'O e-mail é obrigatório.' });
    }

    try {
        const { error } = await supabase.auth.signInWithOtp({
            email: email,
            options: {
                shouldCreateUser: false
            }
        });

        if (error) {
            return res.status(400).json({ error: error.message });
        }

        return res.status(200).json({ message: 'Código de verificação enviado com sucesso para o e-mail!' });
    } catch (err) {
        console.error('Erro interno no servidor ao enviar o OTP:', err);
        return res.status(500).json({ error: 'Erro interno no servidor.' });
    }
});

// --- ROTA DE BACKEND PARA VERIFICAÇÃO DE OTP (2FA) ---
app.post('/api/auth/verify-otp', async (req, res) => {
    const { email, token } = req.body;

    if (!email || !token) {
        return res.status(400).json({ error: 'E-mail e código de verificação são obrigatórios.' });
    }

    try {
        const { data, error } = await supabase.auth.verifyOtp({
            email: email,
            token: token,
            type: 'email'
        });

        if (error) {
            return res.status(400).json({ error: error.message });
        }

        return res.status(200).json({
            message: 'Autenticação bem-sucedida!',
            session: data.session,
            user: data.user
        });
    } catch (err) {
        console.error('Erro interno no servidor ao verificar OTP:', err);
        return res.status(500).json({ error: 'Erro interno no servidor.' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
