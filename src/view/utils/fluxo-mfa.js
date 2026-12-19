import {supabase} from './supabaseClient.js';
import {renderMFAConfig} from '../pages/mfaConfig.js';
export async function iniciarMFA(container, dados, perfil) {
    if (!dados.session?.access_token || !dados.session?.refresh_token) { const p=document.createElement('p');p.className='ct-confirmacao-email';p.textContent='Conta criada. Abra o link enviado ao seu e-mail para confirmar o cadastro e configurar o autenticador, sem refazer o login.';container.replaceChildren(p);return; }
    const {error}=dados.sessaoInstalada?{error:null}:await supabase.auth.setSession(dados.session);
    if(error) throw error;
    localStorage.removeItem('token');
    localStorage.removeItem('usuarioLogado');
    const {data,error:erro}=await supabase.auth.mfa.listFactors();
    if(erro) throw erro;
    const fator=data.totp?.find(f=>f.status==='verified');
    if(!fator) for(const f of (data.all||[]).filter(f=>f.factor_type==='totp'&&f.status==='unverified')) await supabase.auth.mfa.unenroll({factorId:f.id});
    container.replaceChildren(renderMFAConfig({mode:fator?'verify':'enroll',factorId:fator?.id,aoConcluir:async sessao=>{
        localStorage.setItem('token',sessao.access_token);
        localStorage.setItem('usuarioLogado',JSON.stringify({...dados.user,perfil_usuario:perfil}));
        localStorage.setItem('perfilUsuario',perfil);
        location.hash='#dashboard-'+perfil.toLowerCase();
    }}));
}
