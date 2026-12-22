import 'dotenv/config';
<<<<<<< Updated upstream
import express from 'express';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { ambienteConfigurado, configuracaoPublica, supabase } from './src/config/supabase.js';
import authRoutes from './src/routes/authRoutes.js';
=======
import painelRoutes from './src/routes/painelRoutes.js';
import processoRoutes from './src/routes/processoRoutes.js';
import empresaRoutes from './src/routes/empresaRoutes.js';
>>>>>>> Stashed changes
import candidatoRoutes from './src/routes/candidatoRoutes.js';
import filialRoutes from './src/routes/filialRoutes.js';
import recrutadorRoutes from './src/routes/recrutadorRoutes.js';
import vagaRoutes from './src/routes/vagaRoutes.js';
<<<<<<< Updated upstream
=======
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { supabase, criarClientePublico } from './src/config/supabase.js';
import authRoutes from './src/routes/authRoutes.js';
import AuthMiddleware from './src/middlewares/authMiddleware.js';
import EmpresaMiddleware from './src/middlewares/empresaMiddleware.js';
import AuthController from './src/controllers/authController.js';
import EmpresaController from './src/controllers/empresaController.js';
>>>>>>> Stashed changes

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function criarApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(path.join(__dirname, 'src', 'view')));
  app.use('/view', express.static(path.join(__dirname, 'src', 'view')));
  app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', supabase: ambienteConfigurado() ? 'configurado' : 'não configurado' }));
  app.get('/api/supabase-config', (req, res) => res.json(configuracaoPublica()));
  app.use('/api/auth', authRoutes);
  app.use('/autenticacao', authRoutes);
  app.use('/api/candidatos', candidatoRoutes);
  app.use('/api/filiais', filialRoutes);
  app.use('/filiais', filialRoutes);
  app.use('/api/recrutadores', recrutadorRoutes);
  app.use('/recrutadores', recrutadorRoutes);
  app.use('/api/vagas', vagaRoutes);

  app.post('/api/auth/send-otp', async (req, res) => {
    if (!req.body?.email) return res.status(400).json({ erro: 'O e-mail é obrigatório.' });
    const { error } = await supabase.auth.signInWithOtp({ email: req.body.email, options: { shouldCreateUser: false } });
    return error ? res.status(400).json({ erro: error.message }) : res.json({ mensagem: 'Código enviado com sucesso.' });
  });
  app.post('/api/auth/verify-otp', async (req, res) => {
    const { email, token } = req.body || {};
    if (!email || !token) return res.status(400).json({ erro: 'E-mail e código são obrigatórios.' });
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    return error ? res.status(400).json({ erro: error.message }) : res.json(data);
  });

  app.use((req, res, next) => req.path.startsWith('/api/') ? res.status(404).json({ erro: 'Rota não encontrada.' }) : next());
  app.get('*splat', (req, res) => res.sendFile(path.join(__dirname, 'src', 'view', 'index.html')));
  app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  });
  return app;
}

<<<<<<< Updated upstream
const executadoDiretamente = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (executadoDiretamente) {
  const port = Number(process.env.PORT) || 3000;
  criarApp().listen(port, () => console.log(`Conecta Talent em http://localhost:${port}`));
}
=======
const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SECRET_KEY;

const supabaseAdmin = serviceRoleKey
    ? createClient(process.env.SUPABASE_URL, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false }
      })
    : null;

app.use('/api/candidatos/curriculos', express.json({ limit: '8mb' }));
app.use(express.json());

// --- CONFIGURAÇÃO DE FICHEIROS ESTÁTICOS ---
app.use(express.static(path.join(__dirname, 'src', 'view')));
app.use('/view', express.static(path.join(__dirname, 'src', 'view')));
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
app.use('/src/view', express.static(path.join(__dirname, 'src', 'view')));

// --- ROTA RAIZ ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'view', 'index.html'));
});

// --- ROTA DE RETORNO OAUTH / MFA ---
app.get('/oauth-retorno', (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'view', 'index.html'));
});

app.get(['/redefinir-senha', '/recrutador-acesso', '/cadastro-confirmado'], (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'view', 'index.html'));
});

// --- ROTA DE CONFIGURAÇÃO DO SUPABASE ---
app.get('/api/supabase-config', (req, res) => {
    res.json({
        supabaseUrl: process.env.SUPABASE_URL,
        supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY
    });
});

// --- ROTA PARA SOLICITAR LINK DE RECUPERAÇÃO DE SENHA ---
app.post('/autenticacao/esqueci-senha', async (req, res) => {
    const { email } = req.body;

    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }

    try {
        const { error } = await criarClientePublico().auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${(process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '')}/${req.body.recrutador === true ? 'recrutador-acesso' : 'redefinir-senha'}`
        });

        if (error) {
            return res.status(400).json({ erro: error.message });
        }

        return res.status(200).json({
            mensagem: 'Se o e-mail estiver cadastrado, receberá o link de redefinição. Verifique a caixa de entrada e o spam.'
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

    if (typeof novaSenha !== 'string' || novaSenha.length < 8 || !/[A-Za-z]/.test(novaSenha) || !/\d/.test(novaSenha)) {
        return res.status(400).json({ erro: 'A senha deve ter pelo menos 8 caracteres, uma letra e um número.' });
    }

    try {
        const supabaseUser = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_PUBLISHABLE_KEY,
            {
                auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
            }
        );

        if (!refresh_token) return res.status(400).json({ erro: 'Link incompleto. Solicite outro.' });
        if (refresh_token) {
            const { error: sessaoErro } = await supabaseUser.auth.setSession({ access_token, refresh_token });
            if (sessaoErro) return res.status(401).json({ erro: 'Link inválido ou expirado. Solicite outro.' });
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
app.use('/api/empresas', empresaRoutes);
app.use('/api/candidatos', candidatoRoutes);
app.use('/api/filiais', filialRoutes);
app.use('/adicionar/filial', filialRoutes);
app.use('/api/recrutadores', recrutadorRoutes);
app.use('/api/vagas', vagaRoutes);
app.use('/api/processos', processoRoutes);
app.use('/api/painel', painelRoutes);
app.get('/api/auth/me', AuthMiddleware.validarToken, (req, res) => {
    res.json({ user: req.usuario });
});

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

// --- ROTA PARA RESETAR FATORES MFA DO UTILIZADOR AUTENTICADO ---
app.post('/api/auth/mfa/resetar', async (req, res) => {
    if (!supabaseAdmin) {
        return res.status(503).json({ erro: 'SUPABASE_SERVICE_ROLE_KEY não configurado no servidor.' });
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
        return res.status(401).json({ erro: 'Token de autenticação ausente.' });
    }

    try {
        const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
        if (userError || !userData?.user) {
            return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
        }

        const userId = userData.user.id;
        const { data: factorsData, error: listError } = await supabaseAdmin.auth.admin.mfa.listFactors({
            userId
        });
        if (listError) {
            return res.status(500).json({ erro: listError.message });
        }

        const fatoresTotp = (factorsData?.factors || []).filter((f) => f.factor_type === 'totp');
        for (const fator of fatoresTotp) {
            const { error: deleteError } = await supabaseAdmin.auth.admin.mfa.deleteFactor({
                id: fator.id,
                userId
            });
            if (deleteError) {
                return res.status(500).json({ erro: deleteError.message });
            }
        }

        return res.status(200).json({ ok: true, removidos: fatoresTotp.length });
    } catch (err) {
        console.error('Erro ao resetar MFA:', err);
        return res.status(500).json({ erro: 'Erro interno ao resetar MFA.' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor em execução em http://localhost:${PORT}`);
});
>>>>>>> Stashed changes
