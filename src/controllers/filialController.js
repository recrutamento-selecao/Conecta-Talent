import { supabaseAdmin } from '../config/supabase.js';
import { lerCorpo } from '../validators/filialValidator.js';

const tabela = 'filial';
export async function listarFiliais(req, res) {
  const { data, error } = await supabaseAdmin.from(tabela).select('*').eq('id_empresa', req.idEmpresa).order('nome_fantasia');
  return error ? res.status(500).json({ erro: error.message }) : res.json(data);
}
export async function criarFilial(req, res) {
  const { dados, campos } = lerCorpo(req.body);
  if (Object.keys(campos).length) return res.status(400).json({ erro: 'Dados inválidos.', campos });
  const { data, error } = await supabaseAdmin.from(tabela).insert({ ...dados, id_empresa: req.idEmpresa }).select().single();
  return error ? res.status(400).json({ erro: error.message }) : res.status(201).json(data);
}
export async function atualizarFilial(req, res) {
  const { dados, campos } = lerCorpo(req.body);
  if (Object.keys(campos).length) return res.status(400).json({ erro: 'Dados inválidos.', campos });
  const { data, error } = await supabaseAdmin.from(tabela).update(dados).eq('id_filial', req.params.id).eq('id_empresa', req.idEmpresa).select().maybeSingle();
  if (error) return res.status(400).json({ erro: error.message });
  return data ? res.json(data) : res.status(404).json({ erro: 'Filial não encontrada.' });
}
export async function excluirFilial(req, res) {
  const { error } = await supabaseAdmin.from(tabela).delete().eq('id_filial', req.params.id).eq('id_empresa', req.idEmpresa);
  return error ? res.status(400).json({ erro: error.message }) : res.status(204).end();
}
