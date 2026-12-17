import { separarTelefone } from '../validators/telefoneValidator.js';

function erro(msg, status = 400) { return Object.assign(new Error(msg), { status }); }

export function validarCandidatoOAuth(usuario) {
    // identities/app_metadata são provenientes do Supabase Auth (não dos dados do formulário).
    const provedores = [...(usuario.app_metadata?.providers || []), ...(usuario.identities || []).map(i => i.provider), usuario.app_metadata?.provider];
    if (!usuario.id || !usuario.email || !usuario.email_confirmed_at || !provedores.some(p => ['google','azure'].includes(p))) {
        throw erro('Autentique-se com uma conta Google ou Microsoft com e-mail confirmado.', 403);
    }
}
export function validarPerfilExistente(perfil) {
    if (perfil && (perfil.perfil_usuario !== 'Candidato' || perfil.ativo !== true)) {
        throw erro('Esta conta não está habilitada para o acesso social de candidato. Use o acesso do seu perfil.', 403);
    }
}
export function validarDadosCandidatoOAuth(dados) {
    const texto = (v, max, campo) => {
        if (typeof v !== 'string' || !v.trim() || v.trim().length > max) throw erro('Informe ' + campo + ' válido.');
        return v.trim();
    };
    const cpf = String(dados.cpf || '').replace(/\D/g, '');
    function digito(s) { const soma = [...s].reduce((a,n,i)=>a+Number(n)*(s.length+1-i),0); return (soma*10)%11%10; }
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf) || digito(cpf.slice(0,9)) !== Number(cpf[9]) || digito(cpf.slice(0,10)) !== Number(cpf[10])) throw erro('Informe um CPF válido.');
    const nascimento = String(dados.data_nascimento || '');
    const data = new Date(nascimento+'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || Number.isNaN(+data) || data.toISOString().slice(0,10)!==nascimento || data >= new Date()) throw erro('Informe uma data de nascimento válida.');
    const e = dados.endereco || {};
    const cep = String(e.cep || '').replace(/\D/g,'');
    const estado = String(e.estado || '').toUpperCase();
    if (cep.length!==8 || !'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(estado)) throw erro('Informe CEP e UF válidos.');
    const telefone = separarTelefone(dados.telefone, dados.tipo_telefone || 'Celular');
    return {
        candidato: { nome:texto(dados.nome,150,'o nome'), cpf:cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'), data_nascimento:nascimento },
        endereco: { logradouro:texto(e.logradouro,150,'o logradouro'), numero:texto(e.numero,10,'o número'), complemento:e.complemento ? texto(e.complemento,100,'o complemento'):null, bairro:texto(e.bairro,100,'o bairro'), cidade:texto(e.cidade,100,'a cidade'), estado, cep:cep.replace(/(\d{5})(\d{3})/,'$1-$2') },
        telefone
    };
}
export class OAuthCandidatoService {
    constructor({ usuarioModel, candidatoModel, authAdmin }) { Object.assign(this,{usuarioModel,candidatoModel,authAdmin}); }
    async status(usuario) {
        validarCandidatoOAuth(usuario);
        const perfil = await this.usuarioModel.buscarPorId(usuario.id);
        validarPerfilExistente(perfil);
        const candidato = await this.candidatoModel.buscarPorIdUsuario(usuario.id);
        if (candidato && !perfil) throw erro('Cadastro inconsistente. Procure o suporte.',409);
        return { cadastro_completo: Boolean(perfil && candidato), user:{id:usuario.id,email:usuario.email, user_metadata:{ name: candidato?.nome || usuario.user_metadata?.full_name || usuario.user_metadata?.name || '', display_name:candidato?.nome || usuario.user_metadata?.full_name || usuario.user_metadata?.name || '' }, ...(perfil&&candidato?{perfil_usuario:'Candidato',perfil:'Candidato'}:{})} };
    }
    async completar(usuario,dados) {
        const anterior = await this.status(usuario);
        if (anterior.cadastro_completo) return anterior;
        const payload = validarDadosCandidatoOAuth(dados);
        await this.candidatoModel.criarPerfilOAuth(usuario.id,payload);
        // O cadastro oficial está no PostgreSQL, não nos metadados editáveis.
        try { await this.authAdmin.updateUserById(usuario.id,{user_metadata:{...usuario.user_metadata, name:payload.candidato.nome, full_name:payload.candidato.nome, display_name:payload.candidato.nome, perfil:'candidato'}}); } catch { /* Não desfaz a transação. */ }
        return this.status(usuario);
    }
}
