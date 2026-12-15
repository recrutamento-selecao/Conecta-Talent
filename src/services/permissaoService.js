import RecrutadorModel from '../models/recrutadorModel.js';
export const chaves = ['gerenciar_vagas','gerenciar_candidatos','processos_seletivos','agenda','relatorios','banco_talentos'];
export function validarPermissoes(dados) {
    if (!dados || typeof dados !== 'object' || Array.isArray(dados) || Object.keys(dados).some(k=>!chaves.includes(k)) || chaves.some(k=>typeof dados[k]!=='boolean')) throw Object.assign(new Error('Informe as seis permissões como valores booleanos.'),{status:400});
    return Object.fromEntries(chaves.map(k=>[k,dados[k]]));
}
export async function permissoesUsuario(usuario) {
    if (usuario.perfil_usuario==='Empresa') return Object.fromEntries(chaves.map(k=>[k,true]));
    const r=await RecrutadorModel.buscarPorUsuario(usuario.id);
    return r?.permissoes || {};
}
