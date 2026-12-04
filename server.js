import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { ambienteConfigurado, configuracaoPublica, supabase } from './src/config/supabase.js';
import authRoutes from './src/routes/authRoutes.js';
import candidatoRoutes from './src/routes/candidatoRoutes.js';
import filialRoutes from './src/routes/filialRoutes.js';
import recrutadorRoutes from './src/routes/recrutadorRoutes.js';
import vagaRoutes from './src/routes/vagaRoutes.js';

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

const executadoDiretamente = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (executadoDiretamente) {
  const port = Number(process.env.PORT) || 3000;
  criarApp().listen(port, () => console.log(`Conecta Talent em http://localhost:${port}`));
}
