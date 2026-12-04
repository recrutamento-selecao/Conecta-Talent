import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { exigirAutenticacao } from '../middlewares/authMiddleware.js';
const router = Router();

router.get('/', async (req, res) => {
  let consulta = supabaseAdmin.from('vaga').select('*').order('data_abertura', { ascending: false });
  if (req.query.status) consulta = consulta.eq('status_vaga', req.query.status);
  const { data, error } = await consulta;
  return error ? res.status(500).json({ erro: error.message }) : res.json(data);
});
router.post('/', exigirAutenticacao, async (req, res) => {
  const titulo = String(req.body?.titulo_vaga || req.body?.titulo || '').trim();
  if (!titulo) return res.status(400).json({ erro: 'O título da vaga é obrigatório.' });
  const { data: recrutador } = await supabaseAdmin.from('recrutador').select('id_recrutador,id_empresa').eq('id_usuario', req.usuario.id).maybeSingle();
  if (!recrutador) return res.status(403).json({ erro: 'Somente recrutadores podem criar vagas.' });
  const vaga = { ...req.body, titulo_vaga: titulo, id_recrutador: recrutador.id_recrutador };
  delete vaga.titulo;
  const { data, error } = await supabaseAdmin.from('vaga').insert(vaga).select().single();
  return error ? res.status(400).json({ erro: error.message }) : res.status(201).json(data);
});
router.put('/:id', exigirAutenticacao, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('vaga').update(req.body).eq('id_vaga', req.params.id).select().maybeSingle();
  return error ? res.status(400).json({ erro: error.message }) : res.json(data);
});
router.delete('/:id', exigirAutenticacao, async (req, res) => {
  const { error } = await supabaseAdmin.from('vaga').delete().eq('id_vaga', req.params.id);
  return error ? res.status(400).json({ erro: error.message }) : res.status(204).end();
});
export default router;
