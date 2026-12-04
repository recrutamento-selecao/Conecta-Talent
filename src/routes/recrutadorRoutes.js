import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { empresaAutenticada } from '../middlewares/empresaAutenticada.js';
const router = Router();
router.use(empresaAutenticada);
router.get('/', async (req, res) => {
  const { data, error } = await supabaseAdmin.from('recrutador').select('*').eq('id_empresa', req.idEmpresa);
  return error ? res.status(500).json({ erro: error.message }) : res.json(data);
});
router.post('/', async (req, res) => {
  const cargo = String(req.body?.cargo || '').trim();
  if (!cargo || !req.body?.id_usuario) return res.status(400).json({ erro: 'Cargo e usuário são obrigatórios.' });
  const { data, error } = await supabaseAdmin.from('recrutador').insert({ cargo, id_usuario: req.body.id_usuario, id_empresa: req.idEmpresa }).select().single();
  return error ? res.status(400).json({ erro: error.message }) : res.status(201).json(data);
});
router.put('/:id', async (req, res) => {
  const { data, error } = await supabaseAdmin.from('recrutador').update({ cargo: req.body?.cargo }).eq('id_recrutador', req.params.id).eq('id_empresa', req.idEmpresa).select().maybeSingle();
  return error ? res.status(400).json({ erro: error.message }) : res.json(data);
});
router.delete('/:id', async (req, res) => {
  const { error } = await supabaseAdmin.from('recrutador').delete().eq('id_recrutador', req.params.id).eq('id_empresa', req.idEmpresa);
  return error ? res.status(400).json({ erro: error.message }) : res.status(204).end();
});
export default router;
