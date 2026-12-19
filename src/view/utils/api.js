import {mostrarMensagem} from './modais.js';
import {supabase} from './supabaseClient.js';
let expirando=false;
export function instalarAvisoSessao(){
 const original=window.fetch.bind(window);
 window.fetch=async (input,options={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.origin);
  const headers=new Headers(options.headers || (input instanceof Request?input.headers:undefined));
  const local=url.origin===location.origin;
  const autenticado=local&&headers.has('Authorization')&&localStorage.getItem('token');
  if(autenticado){
   try{const {data}=await supabase.auth.getSession();if(data?.session?.access_token){headers.set('Authorization','Bearer '+data.session.access_token);localStorage.setItem('token',data.session.access_token);}}catch{}
   options={...options,headers};
  }
  const resposta=await original(input,options);
  if(autenticado&&resposta.status===401&&!expirando){
   expirando=true;let recrutador=false;try{recrutador=JSON.parse(localStorage.getItem('usuarioLogado')||'{}').perfil_usuario?.toLowerCase()==='recrutador';}catch{}
   limparSessao();
   supabase.auth.signOut({scope:'local'}).catch(()=>{});
   mostrarMensagem('Sua sessão expirou. Por segurança, entre novamente para continuar.').then(()=>{location.hash=recrutador?'#login-recrutador':'#login';expirando=false;});
  }
  return resposta;
 };
}
export async function api(caminho, opcoes = {}) {
    const token = localStorage.getItem('token');
    const resposta = await fetch(caminho, {
        ...opcoes,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...opcoes.headers
        }
    });
    const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null);
    if (!resposta.ok) throw new Error(dados?.erro || 'Falha na operação.');
    return dados;
}
export function limparSessao() {
    for (const chave of ['token', 'usuarioLogado', 'perfilUsuario', 'conecta_talent_perfil_candidato_v1']) localStorage.removeItem(chave);
    delete window.perfilCandidatoState;
}
