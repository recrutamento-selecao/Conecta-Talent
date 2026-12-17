import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

// Validação de segurança para garantir que as variáveis existem
if (!supabaseUrl || !supabaseKey || !supabaseSecret) {
    throw new Error("Configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY e SUPABASE_SECRET_KEY no .env do servidor.");
}

// CLIENTE ADMINISTRATIVO (Service Role) - SOMENTE NO BACKEND
export const supabaseAdmin = createClient(supabaseUrl, supabaseSecret, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false
  }
});

// CLIENTE PÚBLICO (Anon/Publishable)
export function criarClientePublico() {
    return createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
    });
}
export const supabase = criarClientePublico();

export default supabase;



export function criarClienteAutenticado(token) {
    return createClient(supabaseUrl, supabaseKey, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
    });
}
