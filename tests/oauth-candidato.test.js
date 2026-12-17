import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OAuthCandidatoService, validarDadosCandidatoOAuth } from '../src/services/oauthCandidatoService.js';
const auth={id:'auth-uuid',email:'teste@example.invalid',email_confirmed_at:'2024-01-01',app_metadata:{provider:'google',providers:['google']},user_metadata:{name:'Nome OAuth'}};
const dados={id_usuario:'uuid-forjado',perfil_usuario:'Administrador',email:'outro@example.invalid',nome:'Nome Teste',cpf:'529.982.247-25',data_nascimento:'1990-01-01',telefone:'(11) 91234-5678',tipo_telefone:'Celular',endereco:{logradouro:'Rua Teste',numero:'10',bairro:'Centro',cidade:'São Paulo',estado:'SP',cep:'01000-000'}};
function ambiente(perfil=null,candidato=null){
    const chamadas=[];
    const service = new OAuthCandidatoService({
        usuarioModel:{buscarPorId:async id=>{assert.equal(id,auth.id);return perfil;}},
        candidatoModel:{buscarPorIdUsuario:async id=>{assert.equal(id,auth.id);return candidato;},criarPerfilOAuth:async (id,payload)=>{chamadas.push([id,payload]);perfil={perfil_usuario:'Candidato',ativo:true};candidato={id_candidato:1,nome:payload.candidato.nome};}},
        authAdmin:{updateUserById:async()=>{}}
    });return {service,chamadas};
}
test('novo usuário social ainda sem usuário público precisa concluir cadastro',async()=>{
    const {service,chamadas}=ambiente();
    const r=await service.status(auth);
    assert.equal(r.cadastro_completo,false);
    assert.equal(r.user.perfil_usuario,undefined);
    assert.equal(chamadas.length,0);
});
test('cadastro cria perfil pelo UUID autenticado e ignora perfil/UUID enviados pelo cliente',async()=>{
    const {service,chamadas}=ambiente();
    const r=await service.completar(auth,dados);
    assert.equal(chamadas[0][0],auth.id);
    assert.equal(chamadas[0][1].candidato.cpf,'529.982.247-25');
    assert.equal(chamadas[0][1].perfil_usuario,undefined);
    assert.equal(r.user.email,auth.email);
    assert.equal(r.user.perfil_usuario,'Candidato');
    assert.equal(r.cadastro_completo,true);
});
test('novo login Azure usa o mesmo registro, sem duplicação',async()=>{
    const {service,chamadas}=ambiente({perfil_usuario:'Candidato',ativo:true},{id_candidato:1,nome:'Nome Teste'});
    const r=await service.completar({...auth,app_metadata:{provider:'azure'}},dados);
    assert.equal(r.cadastro_completo,true);
    assert.equal(chamadas.length,0);
});
test('perfil existente não pode ser convertido em candidato, nem reativado',async()=>{
    for(const perfil of [{perfil_usuario:'Empresa',ativo:true},{perfil_usuario:'Recrutador',ativo:true},{perfil_usuario:'Candidato',ativo:false}]){
        const {service,chamadas}=ambiente(perfil);
        await assert.rejects(service.completar(auth,dados),/não está habilitada/);
        assert.equal(chamadas.length,0);
    }
});
test('provedor não admitido ou e-mail não confirmado rejeita cadastro',async()=>{
    const {service}=ambiente();
    await assert.rejects(service.status({...auth,app_metadata:{provider:'email'}}),/Autentique-se/);
    await assert.rejects(service.status({...auth,email_confirmed_at:null}),/Autentique-se/);
});
test('CPF inválido e endereço incompleto não são gravados',async()=>{
    const {service,chamadas}=ambiente();
    await assert.rejects(service.completar(auth,{...dados,cpf:'11111111111'}),/CPF/);
    await assert.rejects(service.completar(auth,{...dados,endereco:{}}),/CEP/);
    assert.equal(chamadas.length,0);
});
test('data impossível e número de telefone inválido são rejeitados',()=>{
    assert.throws(()=>validarDadosCandidatoOAuth({...dados,data_nascimento:'2000-02-31'}),/data de nascimento/);
    assert.throws(()=>validarDadosCandidatoOAuth({...dados,telefone:'123'}),/telefone/);
});
