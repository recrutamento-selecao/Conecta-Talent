import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GLOBAL_KEY = '__conecta_talent_supabase_client_v1__';
let supabasePromise = null;

async function getSupabase() {
    const globalRef = globalThis[GLOBAL_KEY];
    if (globalRef?.instance) return globalRef.instance;
    if (supabasePromise) return supabasePromise;

    supabasePromise = (async () => {
        try {
            const response = await fetch('/api/supabase-config');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} ao carregar /api/supabase-config`);
            }

            const config = await response.json();
            if (!config?.supabaseUrl || !config?.supabaseKey) {
                console.error('❌ ERRO: As variáveis do Supabase não foram carregadas do servidor!');
            }

            const instance = createClient(config.supabaseUrl, config.supabaseKey, {
                auth: {
                    flowType: 'pkce',
                    detectSessionInUrl: false,
                    persistSession: true,
                    autoRefreshToken: true
                }
            });

            globalThis[GLOBAL_KEY] = { instance };
            return instance;
        } catch (error) {
            supabasePromise = null;
            console.error('Erro ao obter a configuração do Supabase:', error);
            throw error;
        }
    })();

    return supabasePromise;
}

export const supabase = {
    auth: {
        async signInWithOAuth(...args) {
            const client = await getSupabase();
            return client.auth.signInWithOAuth(...args);
        },
        async exchangeCodeForSession(...args) {
            const client = await getSupabase();
            return client.auth.exchangeCodeForSession(...args);
        },
        async signInWithPassword(...args) {
            const client = await getSupabase();
            return client.auth.signInWithPassword(...args);
        },
        async verifyOtp(...args) {
            const client = await getSupabase();
            return client.auth.verifyOtp(...args);
        },
        async signInWithOtp(...args) {
            const client = await getSupabase();
            return client.auth.signInWithOtp(...args);
        },
        async signOut(...args) {
            const client = await getSupabase();
            return client.auth.signOut(...args);
        },
        async getSession(...args) {
            const client = await getSupabase();
            return client.auth.getSession(...args);
        },
        async setSession(...args) {
            const client = await getSupabase();
            return client.auth.setSession(...args);
        },
        async getUser(...args) {
            const client = await getSupabase();
            return client.auth.getUser(...args);
        },
        async onAuthStateChange(callback) {
            const client = await getSupabase();
            return client.auth.onAuthStateChange(callback);
        },
        mfa: {
            async enroll(...args) {
                const client = await getSupabase();
                return client.auth.mfa.enroll(...args);
            },
            async challenge(...args) {
                const client = await getSupabase();
                return client.auth.mfa.challenge(...args);
            },
            async verify(...args) {
                const client = await getSupabase();
                return client.auth.mfa.verify(...args);
            },
            async unenroll(...args) {
                const client = await getSupabase();
                return client.auth.mfa.unenroll(...args);
            },
            async listFactors(...args) {
                const client = await getSupabase();
                return client.auth.mfa.listFactors(...args);
            },
            async getAuthenticatorAssuranceLevel(...args) {
                const client = await getSupabase();
                return client.auth.mfa.getAuthenticatorAssuranceLevel(...args);
            }
        }
    }
};

export default supabase;