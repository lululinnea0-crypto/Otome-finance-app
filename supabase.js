// ==========================================
// CDM FINANCE - CONFIGURACION DE SUPABASE
// ==========================================

const hostname = window.location.hostname;

// Detectar entorno local
const IS_DEV = [
  'localhost',
  '127.0.0.1',
  '[::1]'
].includes(hostname);

// Detectar entorno de produccion
const IS_PROD = hostname === 'lululinnea0-crypto.github.io';

// Evitar conexiones desde entornos desconocidos
if (!IS_DEV && !IS_PROD) {
  throw new Error('Entorno no autorizado');
}

// Base de datos de produccion
const PROD_URL = 'https://qyscorbxouoyafnfcjin.supabase.co';

const PROD_KEY = 'sb_publishable_ClNkEkxKVoU7b1MouSUClQ_LYU_6Tm4';

// Base de datos de desarrollo
const DEV_URL = 'https://ejpvsomznsbmkpouajfp.supabase.co';

const DEV_KEY = 'sb_publishable_FgkaufAo57pDqaKJEtc6cw_lFcT6KmU';

// Seleccionar base de datos automaticamente
const SUPABASE_URL = IS_DEV ? DEV_URL : PROD_URL;
const SUPABASE_KEY = IS_DEV ? DEV_KEY : PROD_KEY;

// Inicializar Supabase
window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log('CDM Finance');
console.log('Entorno:', IS_DEV ? 'DESARROLLO' : 'PRODUCCION');
console.log('Supabase conectado a:', SUPABASE_URL);