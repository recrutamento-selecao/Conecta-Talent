import { Router } from 'express';
import { supabase } from '../config/supabase.js';
import { exigirAutenticacao } from '../middlewares/authMiddleware.js';
import { normalizarCadastroCandidato, normalizarPerfilCandidato } from '../services/candidatoPayload.js';

const router = Router();
router.post('/cadastro', async (req, res) => {
  try {
    const cadastro = normalizarCadastroCandidato(req.body);
    const { data, error } = await supabase.auth.signUp({ email: cadastro.email, password: cadastro.senha, options: { data: cadastro.metadados } });
    if (error) return res.status(400).json({ erro: error.message });
    return res.status(201).json({ mensagem: 'Cadastro realizado. Verifique seu e-mail.', user: data.user });
  } catch (error) { return res.status(400).json({ erro: error.message }); }
});
router.use(exigirAutenticacao);
router.get('/perfil', async (req, res) => {
  const { data, error } = await req.supabase.rpc('obter_perfil_candidato');
  if (error) return res.status(500).json({ erro: 'Não foi possível consultar o perfil.' });
  return res.json({ perfil: data || null, email: req.usuario.email || '' });
});
router.put('/perfil', async (req, res) => {
  try {
    const perfil = normalizarPerfilCandidato(req.body, req.usuario.email);
    const { data, error } = await req.supabase.rpc('salvar_perfil_candidato', { dados: perfil });
    if (error) return res.status(500).json({ erro: 'Não foi possível salvar o perfil.' });
    return res.json({ mensagem: 'Perfil salvo com sucesso.', perfil: data });
  } catch (error) { return res.status(400).json({ erro: error.message }); }
});
export default router;
