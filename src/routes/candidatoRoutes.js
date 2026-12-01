import { Router } from 'express';
import { supabase } from '../config/supabase.js';
import { exigirAutenticacao } from '../middleware/autenticacao.js';
import {
  normalizarCadastroCandidato,
  normalizarPerfilCandidato
} from '../services/candidatoPayload.js';

const router = Router();

router.post('/cadastro', async (req, res) => {
  let cadastro;
  try {
    cadastro = normalizarCadastroCandidato(req.body);
  } catch (error) {
    return res.status(400).json({ erro: error.message });
  }

  const { data, error } = await supabase.auth.signUp({
    email: cadastro.email,
    password: cadastro.senha,
    options: {
      data: cadastro.metadados
    }
  });

  if (error) {
    console.error('Erro ao cadastrar candidato:', error);
    const emailEmUso = error.code === 'user_already_exists'
      || /already registered|already exists/i.test(error.message || '');
    return res.status(emailEmUso ? 409 : 400).json({
      erro: emailEmUso
        ? 'Ja existe uma conta cadastrada com este e-mail.'
        : 'Nao foi possivel realizar o cadastro do candidato.'
    });
  }

  if (!data.user || data.user.identities?.length === 0) {
    return res.status(409).json({ erro: 'Ja existe uma conta cadastrada com este e-mail.' });
  }

  return res.status(201).json({
    mensagem: data.session
      ? 'Cadastro realizado com sucesso.'
      : 'Cadastro realizado. Confirme o e-mail para ativar sua conta.',
    email: cadastro.email,
    confirmacaoEmailPendente: !data.session
  });
});

router.use(exigirAutenticacao);

router.get('/perfil', async (req, res) => {
  const { data, error } = await req.supabase.rpc('obter_perfil_candidato');

  if (error) {
    console.error('Erro ao consultar perfil do candidato:', error);
    return res.status(500).json({ erro: 'Nao foi possivel consultar o perfil do candidato.' });
  }

  return res.json({
    perfil: data || null,
    email: req.auth.usuario.email || ''
  });
});

router.put('/perfil', async (req, res) => {
  let perfil;
  try {
    perfil = normalizarPerfilCandidato(req.body, req.auth.usuario.email);
  } catch (error) {
    return res.status(400).json({ erro: error.message });
  }

  const { data, error } = await req.supabase.rpc('salvar_perfil_candidato', {
    dados: perfil
  });

  if (error) {
    console.error('Erro ao salvar perfil do candidato:', error);
    const conflito = error.code === '23505';
    return res.status(conflito ? 409 : 500).json({
      erro: conflito
        ? 'CPF ou outro dado unico ja esta cadastrado.'
        : 'Nao foi possivel salvar o perfil do candidato.'
    });
  }

  return res.json({
    mensagem: 'Dados do candidato e endereco salvos com sucesso.',
    perfil: data
  });
});

export default router;
