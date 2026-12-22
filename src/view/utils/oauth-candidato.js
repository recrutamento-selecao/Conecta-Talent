import { supabase } from './supabaseClient.js';
import { encerrarSessao } from './sessao.js';
import { mostrarMensagem } from './modais.js';
import { renderMFAConfig } from '../pages/mfaConfig.js';

const CHAVE_PERFIL_OAUTH = 'oauthPerfilAlvo';
const CHAVE_PENDENTE_CANDIDATO = 'cadastroOAuthPendente';
const CHAVE_PENDENTE_EMPRESA = 'cadastroEmpresaOAuthPendente';

function normalizarPerfil(perfil) {
    return String(perfil || '').toLowerCase() === 'empresa' ? 'empresa' : 'candidato';
}

export async function iniciarOAuthCandidato(provedor, perfil = 'candidato') {
    const provider = provedor === 'microsoft' ? 'azure' : provedor;
    const perfilAlvo = normalizarPerfil(perfil);
    if (!['google', 'azure'].includes(provider)) throw new Error('Provedor não permitido.');

    await encerrarSessao();
    sessionStorage.setItem('oauthCandidatoEmCurso', '1');
    sessionStorage.setItem(CHAVE_PERFIL_OAUTH, perfilAlvo);

    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: window.location.origin + '/oauth-retorno',
                scopes: provider === 'azure' ? 'email profile openid' : undefined,
                skipBrowserRedirect: true
            }
        });
        if (error || !data?.url) throw new Error(error?.message || 'Provedor indisponível.');
        window.location.assign(data.url);
    } catch (e) {
        sessionStorage.removeItem('oauthCandidatoEmCurso');
        sessionStorage.removeItem(CHAVE_PERFIL_OAUTH);
        throw e;
    }
}

async function requisicao(caminho, dados, idEsperado) {
    const { data, error } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (error || !token || (idEsperado && data.session.user?.id !== idEsperado)) {
        throw new Error('Sessão expirada ou alterada. Entre novamente com Google ou Microsoft.');
    }
    const res = await fetch(caminho, {
        method: dados ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        ...(dados ? { body: JSON.stringify(dados) } : {})
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.erro || 'Não foi possível validar o cadastro.');
    return { json, token };
}

function efetivar({ json, token }, perfilEsperado) {
    const perfilBanco = json.user?.perfil_usuario;
    if (!json.cadastro_completo || !['Candidato', 'Empresa'].includes(perfilBanco)) {
        throw new Error('Cadastro ainda não concluído.');
    }
    const perfilMinusculo = perfilBanco.toLowerCase();
    localStorage.setItem('token', token);
    localStorage.setItem('usuarioLogado', JSON.stringify(json.user));
    localStorage.setItem('perfilUsuario', perfilBanco);
    localStorage.setItem('perfilSelecionado', perfilEsperado || perfilMinusculo);
    sessionStorage.removeItem(CHAVE_PENDENTE_CANDIDATO);
    sessionStorage.removeItem(CHAVE_PENDENTE_EMPRESA);
    sessionStorage.removeItem(CHAVE_PERFIL_OAUTH);
}

export function cadastroOAuthPendente() {
    try { return JSON.parse(sessionStorage.getItem(CHAVE_PENDENTE_CANDIDATO) || 'null'); }
    catch { return null; }
}

export function cadastroEmpresaOAuthPendente() {
    try { return JSON.parse(sessionStorage.getItem(CHAVE_PENDENTE_EMPRESA) || 'null'); }
    catch { return null; }
}

export async function finalizarCadastroOAuth(dados) {
    const pendente = cadastroOAuthPendente();
    if (!pendente?.id) throw new Error('Acesse novamente pelo Google ou Microsoft.');
    const resposta = await requisicao('/autenticacao/candidato/completar-perfil', dados, pendente.id);
    efetivar(resposta, 'candidato');
}

export async function finalizarCadastroEmpresaOAuth(dados) {
    const pendente = cadastroEmpresaOAuthPendente();
    if (!pendente?.id) throw new Error('Acesse novamente pelo Google ou Microsoft.');
    const resposta = await requisicao('/autenticacao/oauth/empresa/completar-perfil', dados, pendente.id);
    efetivar(resposta, 'empresa');
}

export async function processarRetornoOAuth(iniciarRouter) {
    const app = document.getElementById('app');
    const voltarLogin = async (msg) => {
        await encerrarSessao();
        sessionStorage.removeItem(CHAVE_PERFIL_OAUTH);
        history.replaceState(null, '', '/#login');
        iniciarRouter();
        await mostrarMensagem(msg);
    };

    try {
        const params = new URLSearchParams(location.search);
        const fragmento = new URLSearchParams(location.hash.slice(1));
        if (params.get('error') || fragmento.get('error')) {
            throw new Error('A autorização foi cancelada ou o provedor recusou o acesso.');
        }

        const code = params.get('code');
        const perfilAlvo = normalizarPerfil(sessionStorage.getItem(CHAVE_PERFIL_OAUTH));
        if (!code || sessionStorage.getItem('oauthCandidatoEmCurso') !== '1') {
            throw new Error('Retorno de autenticação inválido. Inicie novamente o acesso social.');
        }

        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error || !data?.session) {
            throw new Error('Não foi possível validar o retorno do provedor. Inicie novamente o acesso.');
        }

        sessionStorage.removeItem('oauthCandidatoEmCurso');
        history.replaceState(null, '', '/oauth-retorno');

        const { data: fatores, error: erroFatores } = await supabase.auth.mfa.listFactors();
        if (erroFatores) throw new Error('Não foi possível verificar a autenticação em dois fatores.');

        const fator = fatores?.totp?.find((f) => f.status === 'verified');
        const naoVerificados = (fatores?.all || []).filter((f) => f.factor_type === 'totp' && f.status === 'unverified');
        if (!fator) {
            for (const f of naoVerificados) {
                await supabase.auth.mfa.unenroll({ factorId: f.id });
            }
        }

        app.replaceChildren(
            renderMFAConfig({
                mode: fator ? 'verify' : 'enroll',
                factorId: fator?.id,
                aoConcluir: async () => {
                    try {
                        const isEmpresa = perfilAlvo === 'empresa';
                        const rotaStatus = isEmpresa ? '/autenticacao/oauth/empresa' : '/autenticacao/oauth/candidato';
                        const resposta = await requisicao(rotaStatus);

                        let destino = isEmpresa ? '#cadastro-empresa' : '#cadastro-candidato';
                        if (resposta.json.cadastro_completo) {
                            const perfilReal = String(resposta.json.user?.perfil_usuario || '').toLowerCase();
                            efetivar(resposta, perfilReal || perfilAlvo);
                            destino = perfilReal === 'empresa' ? '#dashboard-empresa' : '#dashboard-candidato';
                        } else {
                            localStorage.removeItem('token');
                            localStorage.removeItem('usuarioLogado');
                            localStorage.removeItem('perfilUsuario');
                            const chavePendente = isEmpresa ? CHAVE_PENDENTE_EMPRESA : CHAVE_PENDENTE_CANDIDATO;
                            sessionStorage.setItem(chavePendente, JSON.stringify(resposta.json.user));
                        }

                        history.replaceState(null, '', '/' + destino);
                        iniciarRouter();
                    } catch (e) {
                        await voltarLogin(e.message);
                    }
                }
            })
        );
    } catch (e) {
        await voltarLogin(e.message);
    }
}