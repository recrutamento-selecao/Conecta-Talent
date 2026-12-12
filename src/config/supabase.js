import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
 
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_KEY;
 
if (!supabaseUrl || !supabaseKey) {
  console.error('[config] SUPABASE_URL ou a chave do Supabase não estão definidas no .env');
  process.exit(1);
}
 
const conn = createClient(supabaseUrl, supabaseKey);
export default conn;