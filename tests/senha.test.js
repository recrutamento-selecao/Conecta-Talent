import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmarEAtualizarSenha } from '../src/services/senhaService.js';
function ambiente(id = 'u1', falha = null, falhaAtualizacao = null) {
    const chamadas = [];
    const criarCliente = () => ({ auth: {
        signInWithPassword: async d => { chamadas.push(['login',d]); return { data: { user: { id } }, error: falha }; },
        signOut: async o => { chamadas.push(['sair',o]); return {}; }
    } });
    const admin = { auth: { admin: { updateUserById: async (id,d) => { chamadas.push(['atualizar',id,d]); return {error:falhaAtualizacao}; } } } };
    return { chamadas, criarCliente, admin };
}
const usuario = {id:'u1',email:'teste@example.invalid'};
const senhaAtual = ' Atual@123 ';
const novaSenha = ' Nova@456 ';
test('alteração confirma a identidade e preserva exatamente os caracteres digitados', async () => {
    const env = ambiente();
    await confirmarEAtualizarSenha({usuario,senhaAtual,novaSenha,...env});
    assert.deepEqual(env.chamadas,[['login',{email:usuario.email,password:senhaAtual}],['sair',{scope:'local'}],['atualizar',usuario.id,{password:novaSenha}]]);
});
test('senha incorreta impede a alteração',async()=>{
    const env = ambiente('u1',{message:'credencial inválida'});
    await assert.rejects(confirmarEAtualizarSenha({usuario,senhaAtual,novaSenha,...env}),/Senha atual incorreta/);
    assert.equal(env.chamadas.length,1);
});
test('UUID divergente impede a alteração de outra conta',async()=>{
    const env = ambiente('outra');
    await assert.rejects(confirmarEAtualizarSenha({usuario,senhaAtual,novaSenha,...env}),/confirmar sua identidade/);
    assert.equal(env.chamadas.length,1);
});
test('erro do Supabase não retorna confirmação de sucesso',async()=>{
    const env = ambiente('u1',null,{message:'Falha simulada'});
    await assert.rejects(confirmarEAtualizarSenha({usuario,senhaAtual,novaSenha,...env}),/Falha simulada/);
});
