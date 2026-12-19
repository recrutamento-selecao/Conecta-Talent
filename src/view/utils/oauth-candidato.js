import { supabase } from './supabaseClient.js';
import { encerrarSessao } from './sessao.js';
import { mostrarMensagem } from './modais.js';
import { renderMFAConfig } from '../pages/mfaConfig.js';

export async function iniciarOAuthCandidato(provedor) {
    const provider = provedor === 'microsoft' ? 'azure' : provedor;
    if (!['google','azure'].includes(provider)) throw new Error('Provedor não permitido.');
    await encerrarSessao();
    sessionStorage.setItem('oauthCandidatoEmCurso','1');
    try {
        const {data,error} = await supabase.auth.signInWithOAuth({
            provider, options:{redirectTo:window.location.origin+'/oauth-retorno',scopes:provider==='azure'?'email profile openid':undefined, skipBrowserRedirect:true}
        });
        if (error || !data?.url) throw new Error(error?.message || 'Provedor indisponível.');
        window.location.assign(data.url);
    } catch(e) { sessionStorage.removeItem('oauthCandidatoEmCurso'); throw e; }
}
async function requisicao(caminho, dados, idEsperado) {
    const {data,error} = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if(error || !token || (idEsperado && data.session.user?.id !== idEsperado)) throw new Error('Sessão expirada ou alterada. Entre novamente com Google ou Microsoft.');
    const res = await fetch(caminho,{
        method:dados?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        ...(dados?{body:JSON.stringify(dados)}:{})
    });
    const json = await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(json.erro || 'Não foi possível validar o cadastro.');
    return {json,token};
}
function efetivar({json,token}) {
    if(!json.cadastro_completo || json.user?.perfil_usuario!=='Candidato') throw new Error('Cadastro ainda não concluído.');
    localStorage.setItem('token',token);
    localStorage.setItem('usuarioLogado',JSON.stringify(json.user));
    localStorage.setItem('perfilUsuario','Candidato');
    localStorage.setItem('perfilSelecionado','candidato');
    sessionStorage.removeItem('cadastroOAuthPendente');
}
export function cadastroOAuthPendente() {
    try { return JSON.parse(sessionStorage.getItem('cadastroOAuthPendente') || 'null'); }
    catch { return null; }
}
export async function finalizarCadastroOAuth(dados) {
    const pendente = cadastroOAuthPendente();
    if (!pendente?.id) throw new Error('Acesse novamente pelo Google ou Microsoft.');
    const resposta = await requisicao('/autenticacao/candidato/completar-perfil',dados,pendente.id);
    efetivar(resposta);
}
export async function processarRetornoOAuth(iniciarRouter) {
    const app=document.getElementById('app');
    const voltarLogin=async msg=>{
        await encerrarSessao();
        history.replaceState(null,'','/#login');
        iniciarRouter();
        await mostrarMensagem(msg);
    };
    try {
        const params = new URLSearchParams(location.search);
        const fragmento = new URLSearchParams(location.hash.slice(1));
        if (params.get('error') || fragmento.get('error')) throw new Error('A autorização foi cancelada ou o provedor recusou o acesso.');
        const code=params.get('code');
        if (!code || sessionStorage.getItem('oauthCandidatoEmCurso')!=='1') throw new Error('Retorno de autenticação inválido. Inicie novamente o acesso social.');
        const {data,error}=await supabase.auth.exchangeCodeForSession(code);
        if(error || !data?.session) throw new Error('Não foi possível validar o retorno do provedor. Inicie novamente o acesso.');
        sessionStorage.removeItem('oauthCandidatoEmCurso');
        // Remove o código de uso único da URL antes de renderizar a etapa de segurança.
        history.replaceState(null,'','/oauth-retorno');
        const {data:fatores,error:erroFatores}=await supabase.auth.mfa.listFactors();
        if(erroFatores) throw new Error('Não foi possível verificar a autenticação em dois fatores.');
        const fator=fatores?.totp?.find(f=>f.status==='verified');
        const naoVerificados=(fatores?.all||[]).filter(f=>f.factor_type==='totp'&&f.status==='unverified');
        if(!fator) for(const f of naoVerificados) await supabase.auth.mfa.unenroll({factorId:f.id});
        app.replaceChildren(renderMFAConfig({
            mode:fator?'verify':'enroll',factorId:fator?.id,
            aoConcluir:async ()=>{
                try {
                    const resposta=await requisicao('/autenticacao/oauth/candidato');
                    let destino='#cadastro-candidato';
                    if(resposta.json.cadastro_completo) { efetivar(resposta); destino='#dashboard-candidato'; }
                    else {
                        // Somente nome/e-mail para a interface. Autorização sempre é feita pelo Bearer.
                        localStorage.removeItem('token');
                        localStorage.removeItem('usuarioLogado');
                        localStorage.removeItem('perfilUsuario');
                        sessionStorage.setItem('cadastroOAuthPendente',JSON.stringify(resposta.json.user));
                    }
                    history.replaceState(null,'','/'+destino);
                    iniciarRouter();
                } catch(e) { await voltarLogin(e.message); }
            }
        }));
    } catch(e) { await voltarLogin(e.message); }
}
