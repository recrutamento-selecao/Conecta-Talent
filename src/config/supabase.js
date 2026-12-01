import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Defina SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no arquivo .env.');
}

const opcoesServidor = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false
  }
};

export const supabase = createClient(supabaseUrl, supabaseKey, opcoesServidor);

export function criarClienteAutenticado(accessToken) {
  return createClient(supabaseUrl, supabaseKey, {
    ...opcoesServidor,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  });
}

export default supabase;
