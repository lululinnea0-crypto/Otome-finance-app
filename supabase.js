const SUPABASE_URL = 'https://qyscorbxouoyafnfcjin.supabase.co';

const SUPABASE_KEY = 'sb_publishable_ClNkEkxKVoU7b1MouSUClQ_LYU_6Tm4';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log('Supabase inicializado correctamente');
console.log('Cliente disponible:', window.supabaseClient);