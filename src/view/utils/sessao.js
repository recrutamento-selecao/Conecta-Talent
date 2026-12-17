import { supabase } from './supabaseClient.js';
import { limparSessao } from './api.js';

export async function encerrarSessao() {
    try { await supabase.auth.signOut({ scope: 'local' }); }
    catch { /* A sessão pode já estar revogada após a troca de senha. */ }
    finally {
        limparSessao();
        for (const armazenamento of [localStorage, sessionStorage]) {
            for (const chave of ['token', 'access_token', 'refresh_token', 'supabaseSession', 'usuarioLogado', 'perfilUsuario', 'cadastroOAuthPendente', 'oauthCandidatoEmCurso']) {
                armazenamento.removeItem(chave);
            }
            for (const chave of Object.keys(armazenamento)) {
                if (/^sb-.*-auth-token(?:-.*)?$/.test(chave)) armazenamento.removeItem(chave);
            }
        }
    }
}
