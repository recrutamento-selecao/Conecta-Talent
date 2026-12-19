import {supabase} from './supabaseClient.js';
import {iniciarMFA} from './fluxo-mfa.js';
import {mostrarMensagem} from './modais.js';
export async function confirmarCadastro(iniciarRouter){
    try {
        const p=new URLSearchParams(location.hash.slice(1));
        const {data,error}=await supabase.auth.setSession({access_token:p.get('access_token'),refresh_token:p.get('refresh_token')});
        if(error||!data.session) throw new Error('O link de confirmação expirou. Solicite novo acesso.');
        const res=await fetch('/autenticacao/perfil-confirmado',{headers:{Authorization:'Bearer '+data.session.access_token}});
        const user=await res.json();
        if(!res.ok) throw new Error(user.erro);
        history.replaceState(null,'','/');
        await iniciarMFA(document.getElementById('app'),{session:data.session,user,sessaoInstalada:true},user.perfil_usuario);
        window.addEventListener('hashchange',()=>iniciarRouter(),{once:true});
    } catch(e){history.replaceState(null,'','/#login');iniciarRouter();mostrarMensagem(e.message);}
}
