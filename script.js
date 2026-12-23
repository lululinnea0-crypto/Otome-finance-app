
// ======================================
// OTOME FINANCE ♡
// ======================================

// DATOS DE LA APLICACIÓN

let movements = [];
let goals = [];
let products = [];
let sales = [];
let businessClients = [];
let businessSettings = {};
let debtRecords = [];
let profileSettings = {};
// Nombre del perfil: solo se utiliza en los diálogos de la sesión actual.
function companionProfileName() {
  if (!currentUserId || typeof profileSettings.name !== 'string') return '';
  return profileSettings.name.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 60);
}
function personalizeCompanionMessage(message) {
  const name = companionProfileName();
  if (!name || !message) return message;
  // Conserva la puntuación de preguntas y exclamaciones.
  const text = message.replace(/^[A-ZÁÉÍÓÚÜÑ](?=[a-záéíóúüñ])/, c => c.toLocaleLowerCase('es'));
  return name + ', ' + text;
}
function personalizedGreeting(greeting) {
  const name = companionProfileName();
  return name ? greeting.replace('!', () => ', ' + name + '!') : greeting;
}

function profileDefaultCurrency(){return cdmCurrencies.has(profileSettings.defaultCurrency) ? profileSettings.defaultCurrency : currency;}
function profileAllows(key){return profileSettings[key] !== false;}
let accounts = [];
let editingAccountId = null;
let editingProductIndex = null;
let sellingProductIndex = null;

let previousCompanionMood = null;
// MENSAJES SORPRESA DE LOS PERSONAJES ♡

// IDENTIDAD VISIBLE DE SEREVATHIA
// Los identificadores anteriores se conservan temporalmente para compatibilidad
// con HTML, temas, recuerdos, notificaciones y datos guardados en Supabase.
const serevathiaCompanionIdentity = Object.freeze({
  Nathaniel: { name: 'Aelric Asterion', folder: 'aelric' },
  Castiel: { name: 'Darian Valthor', folder: 'darian' },
  Kentin: { name: 'Renard Everwyn', folder: 'renard' },
  Lysandro: { name: 'Eryndel Sylvaeris', folder: 'eryndel' },
  Armin: { name: 'Vael Nytheris', folder: 'vael' }
});

function serevathiaCompanionName(character) {
  return Object.prototype.hasOwnProperty.call(serevathiaCompanionIdentity, character)
    ? serevathiaCompanionIdentity[character].name
    : 'Tu compañero';
}

function serevathiaCompanionPortrait(character, expression = 'normal') {
  const identity = Object.prototype.hasOwnProperty.call(serevathiaCompanionIdentity, character)
    ? serevathiaCompanionIdentity[character]
    : null;
  if (!identity) return '';
  const supported = ['normal', 'angry', 'happy', 'blush'];
  if (character === 'Nathaniel') supported.push('shy');
  const pose = supported.includes(expression) ? expression : 'normal';
  return `images/serevathia/${identity.folder}/${pose}.png`;
}

const surpriseMessages = {
  Nathaniel: [
    'Incluso entre los deberes del palacio, encuentro un momento para pensar en ti. ¿Cómo va tu día? ♡',
    'Confieso que esperar tus mensajes se ha convertido en una costumbre que no deseo abandonar.',
    'Una gran meta comienza con una decisión pequeña. No subestimes lo que has conseguido hoy.',
    'Si el día ha sido agotador, descansa. Tus sueños merecen que también cuides de ti.'
  ],

  Castiel: [
    '¿Has descansado? No me hagas repetirlo. Hasta los mejores guerreros necesitan una pausa.',
    'No suelo admitirlo, pero me alegra tener noticias tuyas. No te acostumbres. ♡',
    'Si hoy las cosas no salen como esperabas, mañana podrás volver a intentarlo.',
    'He visto batallas más fáciles que organizar un presupuesto. Pero vas por buen camino.'
  ],

  Kentin: [
    '¡Encontré algo que me recordó a ti! Lástima que no pueda guardarlo en tu bolsillo. ♡',
    'Tengo una confesión: ni el tesoro más brillante me distrae tanto como tu sonrisa.',
    '¿Y si hoy buscamos un pequeño ahorro? Hasta las mejores expediciones empiezan con una moneda.',
    'No olvides descansar entre aventuras. ¡Quiero que lleguemos lejos!'
  ],

  Lysandro: [
    'La luz de la luna me recuerda que incluso los días difíciles llegan a su fin. ¿Cómo estás?',
    'Entre tantos silencios, el tuyo es el que más deseo compartir. ♡',
    'Las semillas crecen a su propio ritmo. Tus ahorros también necesitan tiempo y paciencia.',
    'Deseo que hoy encuentres un momento de serenidad, lejos de todas tus preocupaciones.'
  ],

  Armin: [
    'Qué curioso. De todas las cosas que podrían ocupar mi atención, hoy he pensado en ti. ♡',
    'No confundas mi interés con debilidad. Aunque admito que tu compañía me resulta difícil de olvidar.',
    'Los deseos son infinitos; los recursos, no tanto. Elige con cuidado aquello que realmente valoras.',
    'El destino tiene una extraña forma de sorprendernos. Me pregunto qué conseguirás hoy.'
  ]
};
let previousSurpriseMessage = null;
// FELICITACIONES PERSONALIZADAS ♡
const celebrationMessages = {
  Nathaniel: {
    image: serevathiaCompanionPortrait('Nathaniel', 'happy'),
    message: 'Una venta más, fruto de tu esfuerzo. Permíteme felicitarte como mereces. ♡'
  },
  Castiel: {
    image: serevathiaCompanionPortrait('Castiel', 'happy'),
    message: 'Nada mal. Otra venta conseguida. El mérito es tuyo, no de la suerte.'
  },
  Kentin: {
    image: serevathiaCompanionPortrait('Kentin', 'happy'),
    message: '¡Otra venta! A este paso tu negocio será más famoso que mis aventuras. ♡'
  },
  Lysandro: {
    image: serevathiaCompanionPortrait('Lysandro', 'happy'),
    message: 'Un nuevo fruto de tu dedicación. Que esta venta sea el comienzo de muchas más. ♡'
  },
  Armin: {
    image: serevathiaCompanionPortrait('Armin', 'happy'),
    message: 'Otra venta. Tu capacidad para hacer realidad tus planes resulta cada vez más interesante. ♡'
  }
};
let selectedCharacter = null;
let currency = 'ARS';
let currentUserId = null;
// La marca de URL solo bloquea la entrada normal; no autoriza el cambio.
let passwordRecoveryPending = new URLSearchParams(location.search).get('cdm_recovery') === '1' || new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
let passwordRecoveryUserId = null;


// ======================================
// CONTROL DE PANTALLAS
// ======================================

function showScreen(screen) {
  if (passwordRecoveryPending) screen = 'reset';
  for (const [id, name] of [['recovery-section', 'recovery'], ['reset-password-section', 'reset']]) {
    const section = document.getElementById(id);
    if (section) {
      section.hidden = screen !== name;
      if (screen === name) section.style.removeProperty('display');
      else section.style.display = 'none';
    }
  }
  if (screen !== 'app' && typeof movementUI !== 'undefined' && movementUI?.dialog.open) movementUI.dialog.close();
  document.getElementById('auth-section').hidden =
    screen !== 'auth';

  document.getElementById('character-section').hidden =
    screen !== 'character';

  document.getElementById('app-section').hidden =
    screen !== 'app';
}


// ======================================
// DATOS FINANCIEROS
// ======================================

function getFinanceData() {
  return {
    movements,
    goals,
    products,
    sales,
    businessClients,
    businessSettings,
    debtRecords,
    profileSettings,
    accounts,
    character: selectedCharacter,
    currency
  };
}


// GUARDAR DATOS

function saveData() {
  if (!currentUserId) return;

  const financeData = getFinanceData();

  // Cada cuenta tiene su propia clave local.
  localStorage.setItem(
    'otomeFinance_' + currentUserId,
    JSON.stringify(financeData)
  );

  // Guardar en Supabase.
  saveDataToCloud(financeData);
}


// ======================================
// GUARDAR EN SUPABASE
// ======================================

async function saveDataToCloud(financeData) {
  if (!currentUserId) return false;

  try {
    const { error } = await window.supabaseClient
      .from('otome_data')
      .upsert({
        user_id: currentUserId,
        data: financeData,
        updated_at: new Date().toISOString()
      });

    if (error) throw error;

    console.log('Datos guardados en la nube 💗');

    return true;

  } catch (error) {
    console.error('Error al guardar:', error);

    const message = document.getElementById('auth-message');

    if (message) {
      message.textContent =
        'Error al guardar los datos: ' + error.message;
    }

    return false;
  }
}


// ======================================
// RECUPERAR DATOS DE SUPABASE
// ======================================

async function loadDataFromCloud() {
  if (passwordRecoveryPending) return;
  try {
    const { data: { session }, error: sessionError } =
    await window.supabaseClient.auth.getSession();
    
    if (passwordRecoveryPending) return;
    if (sessionError) throw sessionError;
    
    if (!session) {
      currentUserId = null;
      showScreen('auth');
      return;
    }
    
    currentUserId = session.user.id;
    
    const { data, error } = await window.supabaseClient
      .from('otome_data')
      .select('data')
      .eq('user_id', currentUserId)
      .maybeSingle();
    
    if (passwordRecoveryPending) return;
    if (error) throw error;
    
    if (!data || !data.data) {
      movements = [];
      goals = [];
      products = [];
      sales = [];
      businessClients = [];
      businessSettings = {};
      debtRecords = [];
      profileSettings = {};
      accounts = [];
      selectedCharacter = null;
      currency = 'ARS';
      
      showScreen('character');
      return;
    }
    
    const cloudData = data.data;
    profileSettings = cloudData.profileSettings && typeof cloudData.profileSettings === "object" && !Array.isArray(cloudData.profileSettings) ? cloudData.profileSettings : {};
    debtRecords = Array.isArray(cloudData.debtRecords) ? cloudData.debtRecords : [];
    businessClients = Array.isArray(cloudData.businessClients) ? cloudData.businessClients : [];
    businessSettings = cloudData.businessSettings && typeof cloudData.businessSettings === "object" && !Array.isArray(cloudData.businessSettings) ? cloudData.businessSettings : {};
    
    movements = Array.isArray(cloudData.movements) ?
      cloudData.movements : [];
    
    goals = Array.isArray(cloudData.goals) ?
      cloudData.goals : [];
    
    products = Array.isArray(cloudData.products) ?
      cloudData.products : [];
      
    sales = Array.isArray(cloudData.sales)
  ? cloudData.sales : [];
  
  accounts = Array.isArray(cloudData.accounts)
  ? cloudData.accounts : [];
  
    selectedCharacter = cloudData.character || null;
    currency = cloudData.currency || 'ARS';
    // Conservar la denominación histórica; nunca convertir ni asociar retroactivamente.
    movements = movements.map(item => ({...item, currency:item.currency || currency, accountId:item.accountId ?? null}));
    
    localStorage.setItem(
      'otomeFinance_' + currentUserId,
      JSON.stringify(getFinanceData())
    );
    
    if (selectedCharacter) {
      showScreen('app');
      render();
    } else {
      showScreen('character');
    }
    
  } catch (error) {
    console.error('Error al recuperar datos:', error);
    
    const message = document.getElementById('auth-message');
    
    if (message) {
      message.textContent =
        'No se pudieron recuperar tus datos: ' + error.message;
    }
    
    showScreen('auth');
  }
}


// ======================================
// REGISTRO DE CUENTA
// ======================================

async function signUp() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const message = document.getElementById('auth-message');

  if (!email || !password) {
    message.textContent =
      'Completá tu correo y contraseña.';
    return;
  }

  if (password.length < 6) {
    message.textContent =
      'La contraseña debe tener al menos 6 caracteres.';
    return;
  }

  try {
    const { data, error } = await window.supabaseClient.auth.signUp({
      email,
      password
    });

    if (error) throw error;

    if (data.session) {
      currentUserId = data.user.id;

      movements = [];
      goals = [];
      products = [];
      sales = [];
      businessClients = [];
      businessSettings = {};
      debtRecords = [];
      profileSettings = {};
      accounts = [];
      selectedCharacter = null;
      currency = 'ARS';

      message.textContent = '';

      showScreen('character');

    } else {
      message.textContent =
        '¡Cuenta creada! Revisá tu correo para confirmar el registro. 💗';
    }

  } catch (error) {
    message.textContent = error.message;
  }
}


// ======================================
// INICIAR SESIÓN
// ======================================

async function signIn() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const message = document.getElementById('auth-message');

  if (!email || !password) {
    message.textContent =
      'Completá tu correo y contraseña.';
    return;
  }

  try {
    const { error } =
      await window.supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    message.textContent = '¡Bienvenidx de nuevo! 🌸';

    await loadDataFromCloud();

  } catch (error) {
    message.textContent = error.message;
  }
}


// ======================================
// ELEGIR PERSONAJE
// ======================================

document.querySelectorAll('.character').forEach(button => {
  button.addEventListener('click', () => {
    selectedCharacter = button.dataset.character;

    document.querySelectorAll('.character').forEach(item => {
      item.classList.remove('selected');
    });

    button.classList.add('selected');

    document.getElementById('character-message').textContent =
      serevathiaCompanionName(selectedCharacter) + ' te acompañará en esta aventura 💗';
  });
});


// CONTINUAR DESPUÉS DE ELEGIR PERSONAJE

document.getElementById('continue-character')
  .addEventListener('click', async () => {

    const message =
      document.getElementById('character-message');

    if (!selectedCharacter) {
      message.textContent =
        'Primero elegí a tu compañero. 💗';
      return;
    }

    message.textContent = 'Preparando tu espacio... 🌸';

    const financeData = getFinanceData();

    const saved = await saveDataToCloud(financeData);

    if (!saved) {
      message.textContent =
        'No pudimos guardar tu elección. Intentá nuevamente.';
      return;
    }

    localStorage.setItem(
      'otomeFinance_' + currentUserId,
      JSON.stringify(financeData)
    );

    showScreen('app');
    render();
  });


// ======================================
// CERRAR SESIÓN
// ======================================

document.getElementById('signout-button')
  .addEventListener('click', async () => {

    try {
      const { error } = await window.supabaseClient.auth.signOut();

      if (error) throw error;

      currentUserId = null;
      movements = [];
      goals = [];
      products = [];
      sales = [];
      businessClients = [];
      businessSettings = {};
      debtRecords = [];
      profileSettings = {};
      accounts = [];
      selectedCharacter = null;
      currency = 'ARS';

      document.getElementById('auth-email').value = '';
      document.getElementById('auth-password').value = '';
      document.getElementById('auth-message').textContent = '';

      showScreen('auth');

    } catch (error) {
      alert('No se pudo cerrar sesión: ' + error.message);
    }
  });


// ======================================
// CATÁLOGO DE MONEDAS — CDM FINANCE
// ======================================
const cdmCurrencies = new Map([
  ["ARS", "Argentina", "Peso argentino", "🇦🇷"],
  ["USD", "Estados Unidos", "Dólar estadounidense", "🇺🇸"],
  ["EUR", "Unión Europea / España", "Euro", "🇪🇺"],
  ["MXN", "México", "Peso mexicano", "🇲🇽"],
  ["CLP", "Chile", "Peso chileno", "🇨🇱"],
  ["UYU", "Uruguay", "Peso uruguayo", "🇺🇾"],
  ["COP", "Colombia", "Peso colombiano", "🇨🇴"],
  ["BRL", "Brasil", "Real brasileño", "🇧🇷"],
  ["PEN", "Perú", "Sol peruano", "🇵🇪"],
  ["BOB", "Bolivia", "Boliviano", "🇧🇴"],
  ["PYG", "Paraguay", "Guaraní", "🇵🇾"],
  ["VES", "Venezuela", "Bolívar", "🇻🇪"],
  ["CRC", "Costa Rica", "Colón costarricense", "🇨🇷"],
  ["DOP", "República Dominicana", "Peso dominicano", "🇩🇴"],
  ["GTQ", "Guatemala", "Quetzal", "🇬🇹"],
  ["HNL", "Honduras", "Lempira", "🇭🇳"],
  ["NIO", "Nicaragua", "Córdoba nicaragüense", "🇳🇮"],
  ["PAB", "Panamá", "Balboa", "🇵🇦"],
  ["CUP", "Cuba", "Peso cubano", "🇨🇺"],
  ["HTG", "Haití", "Gourde haitiano", "🇭🇹"],
  ["JMD", "Jamaica", "Dólar jamaiquino", "🇯🇲"],
  ["GBP", "Reino Unido", "Libra esterlina", "🇬🇧"],
  ["CAD", "Canadá", "Dólar canadiense", "🇨🇦"],
  ["JPY", "Japón", "Yen", "🇯🇵"],
  ["KRW", "Corea del Sur", "Won surcoreano", "🇰🇷"],
  ["CHF", "Suiza", "Franco suizo", "🇨🇭"],
  ["AUD", "Australia", "Dólar australiano", "🇦🇺"],
  ["NZD", "Nueva Zelanda", "Dólar neozelandés", "🇳🇿"],
  ["CNY", "China", "Yuan chino", "🇨🇳"],
  ["INR", "India", "Rupia india", "🇮🇳"],
  ["ZAR", "Sudáfrica", "Rand", "🇿🇦"],
  ["DKK", "Dinamarca", "Corona danesa", "🇩🇰"],
].map(([code, country, name, flag]) => [code, { country, name, flag }]));

function normalizeCurrencySearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function rememberCurrency(code, label = '') {
  if (!/^[A-Z]{3}$/.test(code || '') || cdmCurrencies.has(code)) return;
  let name = label;
  if (!name) {
    try { name = new Intl.DisplayNames(['es'], { type: 'currency' }).of(code); }
    catch (error) { name = code; }
  }
  cdmCurrencies.set(code, { country: '', name: name || code, flag: '' });
}

function fillCurrencySelect(select, query = '', selected = '') {
  if (!select) return;
  const words = normalizeCurrencySearch(query).split(/\s+/).filter(Boolean);
  const options = [];
  for (const [code, item] of cdmCurrencies) {
    const searchable = normalizeCurrencySearch(`${code} ${item.country} ${item.name}`);
    if (!words.every(word => searchable.includes(word))) continue;
    const label = [item.flag, item.name + ' (' + code + ')', item.country ? '· ' + item.country : ''].filter(Boolean).join(' ');
    options.push(new Option(label, code));
  }
  // No seleccionar automáticamente otra moneda al filtrar.
  if (select.id === 'account-currency') {
    const hint = new Option(options.length ? 'Selecciona una moneda' : 'No se encontraron monedas', '');
    hint.disabled = true;
    options.unshift(hint);
  }
  select.replaceChildren(...options);
  select.value = selected;
  if (select.id === 'account-currency' && !select.value) select.value = '';
}

let accountCurrencyUI = null;

function resetAccountCurrencyPicker(code = currency) {
  const search = document.getElementById('account-currency-search');
  const select = document.getElementById('account-currency');
  if (search) search.value = '';
  rememberCurrency(code);
  fillCurrencySelect(select, '', code);
  if (accountCurrencyUI) accountCurrencyUI.reset();
}

function initializeCurrencyPickers() {
  const modal = ensureAccountModal();
  if (modal?.querySelector('#cdm-currency-picker') && accountCurrencyUI) return;
  const main = document.getElementById('currency');
  const account = document.getElementById('account-currency');
  const search = document.getElementById('account-currency-search');
  for (const select of [main, account]) {
    if (select) for (const opt of select.options) rememberCurrency(opt.value, opt.textContent);
  }
  fillCurrencySelect(main, '', currency);
  resetAccountCurrencyPicker(currency);
  if (!account || !search) return;

  // Keep the original select as the source of truth for addAccount/editAccount.
  const label = document.querySelector('label[for="account-currency-search"]');
  const group = document.createElement('div');
  group.id = 'cdm-currency-picker';
  const trigger = document.createElement('button');
  trigger.id = 'cdm-currency-trigger';
  trigger.type = 'button';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'cdm-currency-panel');
  const panel = document.createElement('div');
  panel.id = 'cdm-currency-panel';
  panel.hidden = true;
  const list = document.createElement('div');
  list.id = 'cdm-currency-options';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Monedas disponibles');
  const status = document.createElement('div');
  status.className = 'cdm-currency-status';
  status.setAttribute('role', 'status');

  search.before(group);
  group.append(trigger, panel, account);
  panel.append(search, list, status);
  account.hidden = true;
  account.tabIndex = -1;
  if (label) {
    label.textContent = 'Moneda';
    label.htmlFor = trigger.id;
  }
  search.type = 'search';
  search.placeholder = 'Buscar país, moneda o código…';
  search.autocomplete = 'off';
  search.setAttribute('aria-label', 'Buscar moneda');

  function badge(code) {
    const el = document.createElement('span');
    el.className = 'cdm-currency-code';
    el.textContent = code;
    return el;
  }
  function details(code, item) {
    const text = document.createElement('span');
    text.className = 'cdm-currency-details';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const country = document.createElement('small');
    country.textContent = item.country || code;
    text.append(name, country);
    return text;
  }
  function updateTrigger() {
    const code = account.value;
    const item = cdmCurrencies.get(code);
    const arrow = document.createElement('span');
    arrow.className = 'cdm-currency-arrow';
    arrow.textContent = '⌄';
    arrow.setAttribute('aria-hidden', 'true');
    if (item) trigger.replaceChildren(badge(code), details(code,item), arrow);
    else trigger.replaceChildren(document.createTextNode('Seleccionar moneda'), arrow);
    trigger.setAttribute('aria-label', 'Moneda: ' + (item ? item.name + ' ' + code : 'sin seleccionar'));
  }
  function close(focus = false) {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus();
  }
  function renderOptions() {
    const words = normalizeCurrencySearch(search.value).split(/\s+/).filter(Boolean);
    list.replaceChildren();
    let count = 0;
    for (const [code,item] of cdmCurrencies) {
      if (!words.every(word => normalizeCurrencySearch(`${code} ${item.name} ${item.country}`).includes(word))) continue;
      count++;
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'cdm-currency-option';
      option.setAttribute('aria-pressed', String(account.value === code));
      option.append(badge(code), details(code,item));
      if (account.value === code) {
        const mark = document.createElement('span');
        mark.className = 'cdm-currency-check';
        mark.textContent = '✓';
        option.append(mark);
      }
      option.addEventListener('click', () => {
        account.value = code;
        account.dispatchEvent(new Event('change', {bubbles:true}));
        close(true);
      });
      list.append(option);
    }
    status.textContent = count ? `${count} ${count === 1 ? 'moneda disponible' : 'monedas disponibles'}` : 'No se encontraron monedas.';
  }
  function open() {
    search.value = '';
    renderOptions();
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    search.focus();
  }
  trigger.addEventListener('click', () => panel.hidden ? open() : close());
  search.addEventListener('input', renderOptions);
  account.addEventListener('change', updateTrigger);
  group.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault(); event.stopPropagation(); close(true);
    }
    if (event.key === 'ArrowDown' && event.target === search) {
      const first = list.querySelector('button');
      if (first) { event.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('click', event => {
    if (!group.contains(event.target)) close();
  });
  accountCurrencyUI = { reset() { close(); updateTrigger(); } };
  updateTrigger();
}

initializeCurrencyPickers();


// ======================================
// FORMATO DE DINERO
// ======================================

function money(value) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency
  }).format(value);
}


// ======================================
// CAMBIAR MONEDA
// ======================================

document.getElementById('currency').addEventListener(
  'change',
  event => {
    const nextCurrency = event.target.value;
    if (!cdmCurrencies.has(nextCurrency) || nextCurrency === currency) return;
    // Los registros antiguos no tienen una moneda individual.
    // Evitar cambiar su denominación por error, sin conversión real.
    if (goals.length || products.length || sales.length) {
      event.target.value = currency;
      alert('Ya tienes objetivos o datos de negocio en ' + currency +
        '. Por ahora no se puede cambiar la moneda general sin alterar el significado de esos importes. Puedes crear cuentas en cualquier moneda desde Mis cuentas.');
      return;
    }
    currency = nextCurrency;
    saveData();
    render();
  }
);


// ======================================
// REGISTRAR INGRESOS Y GASTOS
// ======================================


// ======================================
// FINANZAS: MOVIMIENTOS POR CUENTA Y MONEDA
// ======================================
let editingMovement = null;
let movementUI = null;
const movementField = id => document.getElementById(id);
const movementCurrency = item => item.currency || currency;
const movementDelta = item => (item.type === 'income' ? 1 : -1) * Number(item.amount);
function movementISO(value) {
  const text = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}` : '';
}
function movementToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function movementDateLabel(value) {
  const iso = movementISO(value);
  return iso ? iso.split('-').reverse().join('/') : String(value || 'Sin fecha');
}
function movementMoney(value, code) { return formatAccountMoney(value, code) + ' ' + code; }
function movementAccountName(item) {
  return item.accountId == null ? 'Sin cuenta asociada' : (accounts.find(a => a.id === item.accountId)?.name || 'Cuenta no disponible');
}
function roundMovementBalance(value, code) {
  let digits = 2;
  try { digits = new Intl.NumberFormat('es', {style:'currency',currency:code}).resolvedOptions().maximumFractionDigits; } catch (_) {}
  return Number(value.toFixed(Math.max(digits, 2)));
}
// Calcula todos los cambios antes de modificar saldos, incluso al cambiar de cuenta.
function applyMovementChange(previous, next) {
  const changes = new Map();
  for (const [item, sign] of [[previous,-1],[next,1]]) {
    if (!item || item.accountId == null) continue;
    const account = accounts.find(a => a.id === item.accountId);
    if (!account || (account.currency || 'ARS') !== movementCurrency(item)) {
      throw new Error('La cuenta asociada no está disponible o su moneda no coincide. No se modificó ningún saldo.');
    }
    const delta = sign * movementDelta(item);
    if (!Number.isFinite(delta)) throw new Error('Importe inválido.');
    changes.set(account, (changes.get(account) || 0) + delta);
  }
  const results = [...changes].map(([a, delta]) => [a, roundMovementBalance(Number(a.balance) + delta, a.currency || 'ARS')]);
  if (results.some(([, balance]) => !Number.isFinite(balance))) throw new Error('Saldo inválido.');
  for (const [a, balance] of results) a.balance = balance;
}
function setMovementOptions(select, options, selected) {
  if (!select) return;
  const previous = selected ?? select.value;
  select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
  if ([...select.options].some(o => o.value === previous)) select.value = previous;
}
function movementAccountsOptions(firstLabel) {
  return [['', firstLabel], ...accounts.map(a => [String(a.id), `${a.name || 'Cuenta'} · ${a.currency || 'ARS'}`])];
}
function refreshMovementCurrency() {
  if (!movementUI) return;
  const account = accounts.find(a => String(a.id) === movementField('movement-account').value);
  const select = movementField('movement-currency');
  if (account) {
    rememberCurrency(account.currency || 'ARS');
    select.value = account.currency || 'ARS';
  }
  select.disabled = !!account;
  movementField('movement-help').textContent = account ? `El saldo de ${account.name} se actualizará al guardar.` : 'Este movimiento se registrará sin modificar ninguna cuenta.';
}
function openMovementModal(item = null, type = 'expense') {
  if (item?.debtPaymentId) { alert('Este movimiento se administra desde Deudas y créditos.'); return; }
  if (item?.businessPaymentId) { alert('Este cobro se administra desde CDM Business.'); return; }
  if (!movementUI || !currentUserId) return;
  editingMovement = item;
  movementField('movement-title').textContent = item ? 'Editar movimiento ♡' : 'Nuevo movimiento ♡';
  movementField('movement-type').value = item?.type || type;
  movementField('amount').value = item?.amount ?? '';
  movementField('description').value = item?.description || '';
  const category = movementField('category');
  if (item?.category && ![...category.options].some(o=>o.value===item.category)) category.add(new Option(item.category,item.category));
  category.value = item?.category || '';
  movementField('movement-date').value = item ? movementISO(item.date) : movementToday();
  setMovementOptions(movementField('movement-account'), movementAccountsOptions('Sin cuenta asociada'), item?.accountId == null ? '' : String(item.accountId));
  for (const a of accounts) rememberCurrency(a.currency || 'ARS');
  rememberCurrency(item ? movementCurrency(item) : profileDefaultCurrency());
  fillCurrencySelect(movementField('movement-currency'), '', item ? movementCurrency(item) : profileDefaultCurrency());
  refreshMovementCurrency();
  movementField('movement-error').textContent = '';
  if (!movementUI.dialog.open) movementUI.dialog.showModal();
  movementField('amount').focus();
}
function addMovement(type) {
  if (!movementUI || !currentUserId) return;
  if (!movementUI.dialog.open) { openMovementModal(null,type); return; }
  const amount = Number(movementField('amount').value);
  const description = movementField('description').value.trim();
  const category = movementField('category').value;
  const date = movementField('movement-date').value;
  const chosen = movementField('movement-account').value;
  const account = accounts.find(a => String(a.id) === chosen);
  const code = account ? account.currency || 'ARS' : movementField('movement-currency').value;
  const error = movementField('movement-error');
  if (!['income','expense'].includes(type) || !Number.isFinite(amount) || amount <= 0 || !description || !category || !date || !cdmCurrencies.has(code) || (chosen && !account)) {
    error.textContent = 'Completa el importe, la descripción, la categoría, la fecha y la moneda.'; return;
  }
  if (editingMovement && !movements.includes(editingMovement)) { error.textContent = 'El movimiento ya no está disponible.'; return; }
  const next = {...(editingMovement || {}), amount, description, category, type, date, currency:code, accountId:account ? account.id : null};
  try { applyMovementChange(editingMovement,next); } catch (e) { error.textContent=e.message; return; }
  if (editingMovement) movements[movements.indexOf(editingMovement)] = next;
  else movements.push(next);
  editingMovement = null;
  movementUI.dialog.close();
  saveData(); render();
}
function deleteMovement(item) {
  if (item?.debtPaymentId) { alert('Para corregir este movimiento, entra en Deudas y créditos.'); return; }
  if (item?.businessPaymentId) { alert('Para corregir este cobro, entra en CDM Business.'); return; }
  const index = movements.indexOf(item);
  if (index === -1 || !currentUserId) return;
  if (!confirm('¿Eliminar este movimiento? Si tiene una cuenta asociada, se revertirá su efecto en el saldo.')) return;
  try { applyMovementChange(item,null); } catch (e) { alert(e.message); return; }
  movements.splice(index,1); saveData(); render();
}
function renderMovementHistory() {
  const history = movementField('history');
  if (!history) return;
  const filter = id => movementField(id)?.value || '';
  const accountFilter = filter('movement-filter-account');
  const coinFilter = filter('movement-filter-currency');
  const typeFilter = filter('movement-filter-type');
  const catFilter = filter('movement-filter-category');
  const from = filter('movement-filter-from'), to = filter('movement-filter-to');
  const items = movements.slice().reverse().filter(item => {
    const date = movementISO(item.date);
    return (!accountFilter || (accountFilter==='none' ? item.accountId==null : String(item.accountId)===accountFilter)) &&
      (!coinFilter || movementCurrency(item)===coinFilter) && (!typeFilter || item.type===typeFilter) &&
      (!catFilter || item.category===catFilter) && (!from || (date && date>=from)) && (!to || (date && date<=to));
  });
  history.replaceChildren();
  if (!items.length) { history.textContent = 'No hay movimientos para mostrar.'; return; }
  for (const item of items) {
    const row=document.createElement('div'); row.className='item movement-row';
    const info=document.createElement('div'); info.className='movement-info';
    const name=document.createElement('strong'); name.textContent=item.description;
    const detail=document.createElement('small'); detail.textContent=`${item.category || 'Sin categoría'} · ${movementAccountName(item)}`;
    const date=document.createElement('small'); date.textContent=movementDateLabel(item.date);
    info.append(name,detail,date);
    const actions=document.createElement('div'); actions.className='movement-actions';
    const value=document.createElement('strong'); value.className=item.type==='income'?'green':'red';
    value.textContent=(item.type==='income'?'+ ':'− ')+movementMoney(item.amount,movementCurrency(item));
    const buttons=document.createElement('div'); buttons.className='movement-row-buttons';
    const edit=document.createElement('button'); edit.type='button'; edit.textContent='✎ Editar'; edit.onclick=()=>openMovementModal(item);
    const remove=document.createElement('button'); remove.type='button'; remove.textContent='Eliminar'; remove.onclick=()=>deleteMovement(item);
    if (item.debtPaymentId) buttons.append(Object.assign(document.createElement('small'),{textContent:'Deudas y créditos'})); else if (item.businessPaymentId) buttons.append(Object.assign(document.createElement('small'),{textContent:'Cobro de CDM Business'})); else buttons.append(edit,remove); actions.append(value,buttons); row.append(info,actions); history.append(row);
  }
}
function refreshMovementFilters() {
  if (!movementUI) return;
  setMovementOptions(movementField('movement-filter-account'), [['','Todas las cuentas'],['none','Sin cuenta asociada'],...movementAccountsOptions('').slice(1)]);
  for (const item of movements) rememberCurrency(movementCurrency(item));
  setMovementOptions(movementField('movement-filter-currency'), [['','Todas las monedas'],...[...cdmCurrencies].map(([code,item])=>[code,`${code} · ${item.name}`])]);
  const categories = [...new Set([...movementField('category').options].map(o=>o.value).filter(Boolean).concat(movements.map(m=>m.category).filter(Boolean)))];
  setMovementOptions(movementField('movement-filter-category'), [['','Todas las categorías'],...categories.map(c=>[c,c])]);
}
function initializeMovementUI() {
  const card=movementField('dash-movement'), history=movementField('dash-history'), app=movementField('app-section');
  if (!card || !history || !app || !movementField('amount')) return;
  const fields=['amount','description','category'].map(movementField);
  const css=document.createElement('link'); css.rel='stylesheet'; css.href='finanzas.css?v=1'; document.head.append(css);
  const dialog=document.createElement('dialog'); dialog.id='movement-dialog'; dialog.setAttribute('aria-labelledby','movement-title');
  dialog.innerHTML=`<form id="movement-form"><div class="movement-modal-head"><h2 id="movement-title">Nuevo movimiento ♡</h2><button type="button" id="movement-close" aria-label="Cerrar">×</button></div><label for="movement-type">Tipo de movimiento</label><select id="movement-type"><option value="expense">Gasto</option><option value="income">Ingreso</option></select><div id="movement-original-fields"></div><label for="movement-account">Cuenta</label><select id="movement-account"></select><label for="movement-currency">Moneda</label><select id="movement-currency"></select><p id="movement-help" class="description"></p><label for="movement-date">Fecha</label><input type="date" id="movement-date" required><p id="movement-error" role="alert"></p><button type="submit" class="main-button">Guardar movimiento ♡</button></form>`;
  const holder=dialog.querySelector('#movement-original-fields');
  for (const [field,labelText] of fields.map((f,i)=>[f,['Importe','Descripción','Categoría'][i]])) {const label=document.createElement('label');label.htmlFor=field.id;label.textContent=labelText;field.required=true;holder.append(label,field);}
  card.replaceChildren(); card.innerHTML='<h2>Registrar movimiento</h2><p class="description">Organiza tus ingresos y gastos, con o sin una cuenta asociada.</p><button type="button" class="main-button" id="movement-new-income">＋ Registrar ingreso</button><button type="button" class="main-button secondary" id="movement-new-expense">− Registrar gasto</button>';
  app.append(dialog); movementUI={dialog};
  movementField('movement-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{editingMovement=null;});
  movementField('movement-account').onchange=refreshMovementCurrency;
  movementField('movement-form').onsubmit=e=>{e.preventDefault();addMovement(movementField('movement-type').value);};
  movementField('movement-new-income').onclick=()=>openMovementModal(null,'income');
  movementField('movement-new-expense').onclick=()=>openMovementModal(null,'expense');
  document.querySelectorAll('[data-dash-jump="dash-movement"]').forEach(b=>{b.removeAttribute('data-dash-jump');b.addEventListener('click',()=>openMovementModal());});
  const filters=document.createElement('div'); filters.className='movement-filters';
  filters.innerHTML='<div class="movement-filter-title"><strong>Filtrar movimientos</strong><button type="button" id="movement-clear-filters">Limpiar</button></div><label>Tipo<select id="movement-filter-type"><option value="">Todos</option><option value="income">Ingresos</option><option value="expense">Gastos</option></select></label><label>Categoría<select id="movement-filter-category"></select></label><label>Cuenta<select id="movement-filter-account"></select></label><label>Moneda<select id="movement-filter-currency"></select></label><label>Desde<input type="date" id="movement-filter-from"></label><label>Hasta<input type="date" id="movement-filter-to"></label>';
  history.querySelector('h2').textContent='Historial de movimientos'; history.insertBefore(filters,movementField('history'));
  filters.addEventListener('change',renderMovementHistory);
  movementField('movement-clear-filters').onclick=()=>{filters.querySelectorAll('select,input').forEach(el=>el.value='');renderMovementHistory();};
  refreshMovementFilters();
}


// ======================================
// MOSTRAR ECONOMÍA
// ======================================


function render() {

  

const companions = {
  Nathaniel: {
    image: serevathiaCompanionPortrait('Nathaniel'),
    angryImage: serevathiaCompanionPortrait('Nathaniel', 'angry'),
    happyImage: serevathiaCompanionPortrait('Nathaniel', 'happy'),
    message: 'Los grandes destinos no se construyen por azar. Permíteme acompañarte hacia el tuyo. ♡',
    angryMessage: 'El impulso puede ser un enemigo peligroso. Revisemos tus gastos antes de tomar otra decisión.',
    happyMessage: 'Tu determinación es admirable. Cada día encuentro una nueva razón para sentirme orgulloso de ti. ♡'
  },

  Castiel: {
    image: serevathiaCompanionPortrait('Castiel'),
    angryImage: serevathiaCompanionPortrait('Castiel', 'angry'),
    happyImage: serevathiaCompanionPortrait('Castiel', 'happy'),
    message: 'No soy bueno dando discursos motivadores, pero no pienso dejar que te rindas.',
    angryMessage: 'Los gastos superan los ingresos. Bien, revisemos qué podemos ajustar antes de seguir.',
    happyMessage: 'Vaya... Lo estás haciendo bastante bien. No te acostumbres a mis elogios. ♡'
  },

  Kentin: {
    image: serevathiaCompanionPortrait('Kentin'),
    angryImage: serevathiaCompanionPortrait('Kentin', 'angry'),
    happyImage: serevathiaCompanionPortrait('Kentin', 'happy'),
    message: '¡Toda gran aventura necesita un pequeño tesoro! ¿Comenzamos a construir el nuestro? ♡',
    angryMessage: '¡Eh, espera! Los gastos van ganando terreno. Revisemos el mapa antes de continuar.',
    happyMessage: '¡Mírate! Sabía que podías hacerlo. Ahora tengo otra excusa para celebrarlo contigo. ♡'
  },

  Lysandro: {
    image: serevathiaCompanionPortrait('Lysandro'),
    angryImage: serevathiaCompanionPortrait('Lysandro', 'angry'),
    happyImage: serevathiaCompanionPortrait('Lysandro', 'happy'),
    message: 'Incluso las estrellas más lejanas parecen cercanas cuando avanzamos juntos. Ten paciencia contigo. ♡',
    angryMessage: 'No permitas que los deseos pasajeros te alejen de aquello que verdaderamente anhelas.',
    happyMessage: 'Es hermoso contemplar cómo florecen tus esfuerzos. Me alegra compartir este camino contigo. ♡'
  },

  Armin: {
    image: serevathiaCompanionPortrait('Armin'),
    angryImage: serevathiaCompanionPortrait('Armin', 'angry'),
    happyImage: serevathiaCompanionPortrait('Armin', 'happy'),
    message: 'He contemplado innumerables destinos, pero confieso que el tuyo despierta mi curiosidad. ♡',
    angryMessage: 'Los deseos pueden ser persuasivos. Veamos qué gastos puedes ajustar antes de tomar otra decisión.',
    happyMessage: 'Interesante... Incluso alguien como yo comienza a admirar tu determinación. No dejes de sorprenderme. ♡'
  }
};


  const companion = companions[selectedCharacter];

  if (companion) {
    document.getElementById('companion-image').src = companion.image;
    document.getElementById('companion-name').textContent = serevathiaCompanionName(selectedCharacter);
    document.getElementById('companion-message').textContent = companion.message;
    
    const hour = new Date().getHours();

    let greeting = '¡Buenas noches! 🌙';

    if (hour >= 6 && hour < 12) {
      greeting = '¡Buenos días! ☀️';
    } else if (hour >= 12 && hour < 20) {
      greeting = '¡Buenas tardes! 🌸';
    }

    document.getElementById('companion-message').textContent =
      personalizedGreeting(greeting) + ' ' + companion.message;

  }

  let income = 0;
  let expenses = 0;


  movements.filter(item => movementCurrency(item) === currency).forEach(item => {
    if (item.type === 'income') income += Number(item.amount);
    else if (item.type === 'expense') expenses += Number(item.amount);
  });
  const balanceLabel = document.querySelector('.dash-balance .description');
  if (balanceLabel) balanceLabel.textContent = 'Balance de movimientos · ' + currency;

  // REACCIONES SEGÚN LA SITUACIÓN FINANCIERA ♡

if (companion) {
  let characterImage = companion.image;
  let characterMessage = companion.message;
  let newMood = 'normal';
  
  if (expenses > income) {
    characterImage = companion.angryImage;
    characterMessage = companion.angryMessage;
    newMood = 'angry';
    
  } else if (income > expenses) {
    characterImage = companion.happyImage;
    characterMessage = companion.happyMessage;
    newMood = 'happy';
  }
  
  // AVISO CUANDO CAMBIA EL HUMOR ♡
  
  const moodNotification =
    document.getElementById('mood-notification');
  
  if (
    previousCompanionMood !== null &&
    previousCompanionMood !== newMood
  ) {
    moodNotification.hidden = false;
  }
  
  previousCompanionMood = newMood;
  
  document.getElementById('companion-image').src =
    characterImage;
  
  const hour = new Date().getHours();
  
  let greeting = '¡Buenas noches! 🌙';
  
  if (hour >= 6 && hour < 12) {
    greeting = '¡Buenos días! ☀️';
  } else if (hour >= 12 && hour < 20) {
    greeting = '¡Buenas tardes! 🌸';
  }
  
  document.getElementById('companion-message').textContent =
    personalizedGreeting(greeting) + ' ' + characterMessage;
}

document.getElementById('balance').textContent =
  money(income - expenses);

document.getElementById('income').textContent =
  money(income);

document.getElementById('expenses').textContent =
  money(expenses);

  // RESUMEN VISUAL DE MOVIMIENTOS

  document.getElementById('summary-income').textContent =
    money(income);

  document.getElementById('summary-expenses').textContent =
    money(expenses);

  const total = income + expenses;

  const incomePercentage = total > 0
    ? (income / total) * 100
    : 0;

  const expensePercentage = total > 0
    ? (expenses / total) * 100
    : 0;

  document.getElementById('income-bar').style.width =
    incomePercentage + '%';

  document.getElementById('expense-bar').style.width =
    expensePercentage + '%';
document.getElementById('income-percentage').textContent =
  Math.round(incomePercentage) + '%';

document.getElementById('expense-percentage').textContent =
  Math.round(expensePercentage) + '%';
  const mainCurrencySelect = document.getElementById('currency');
  if (mainCurrencySelect && !Array.from(mainCurrencySelect.options).some(opt => opt.value === currency)) {
    rememberCurrency(currency);
    fillCurrencySelect(mainCurrencySelect, '', currency);
  }
  mainCurrencySelect.value = currency;

  refreshMovementFilters();
  renderMovementHistory();

    renderGoals();
  renderProducts();
  renderSalesHistory();
  renderBusinessSummary();
  renderAccounts();
}


function addAccount() {
  const nameInput = document.getElementById('account-name');
  const typeInput = document.getElementById('account-type');
  const currencyInput = document.getElementById('account-currency');
  const balanceInput = document.getElementById('account-balance');
  const notesInput = document.getElementById('account-notes');

  const name = nameInput.value.trim();
  const type = typeInput.value;
  const code = currencyInput.value;
  const initialBalance = Number(balanceInput.value);

  if (!name) {
    alert('Escribe un nombre para la cuenta.');
    return;
  }

  if (!code) {
    alert('Selecciona una moneda.');
    return;
  }

  if (
    balanceInput.value.trim() === '' ||
    !Number.isFinite(initialBalance) ||
    (editingAccountId === null && initialBalance < 0)
  ) {
    alert('Ingresa un saldo inicial válido.');
    return;
  }

  if (!Array.isArray(accounts)) {
    accounts = [];
  }

  if (editingAccountId !== null) {
    const account = accounts.find(
      item => item.id === editingAccountId
    );

    if (!account) {
      alert('No se encontró la cuenta.');
      return;
    }

    const hasLinks = movements.some(item => item.accountId === account.id);
    if (hasLinks && code !== (account.currency || 'ARS')) { alert('No puedes cambiar la moneda de una cuenta con movimientos asociados.'); return; }
    const oldBalance = Number(account.balance) || 0;
    const oldInitial = Number(account.initialBalance ?? oldBalance);
    account.name = name;
    account.type = type;
    account.currency = code;
    account.initialBalance = hasLinks ? roundMovementBalance(oldInitial + initialBalance - oldBalance, code) : initialBalance;
    account.balance = initialBalance;
    account.notes = notesInput.value.trim();

  } else {
    const account = {
      id: (crypto.randomUUID
        ? crypto.randomUUID()
        : `account-${Date.now()}-${Math.random().toString(16).slice(2)}`),
      name,
      type,
      currency: code,
      initialBalance,
      balance: initialBalance,
      notes: notesInput.value.trim(),
      createdAt: new Date().toISOString()
    };

    accounts.push(account);
  }

  saveData();
  renderAccounts();
  refreshMovementFilters();
  renderMovementHistory();
  closeAccountModal();

  editingAccountId = null;

  nameInput.value = '';
  balanceInput.value = '';
  notesInput.value = '';

  document.querySelector('#account-modal h3').textContent =
    '♡ Nueva cuenta';

  alert('¡Cuenta guardada correctamente!');
}

// =================================
// VENTANA DE NUEVA CUENTA
// =================================

// Recupera el formulario si una versión anterior del HTML lo dejó incompleto.
function ensureAccountModal() {
  const view = document.getElementById('accounts-view');
  if (!view) return null;
  let modal = document.getElementById('account-modal');
  const required = ['account-name','account-type','account-currency-search','account-currency','account-balance','account-notes'];
  if (!modal || !required.every(id => modal.querySelector('#' + id)) || !modal.querySelector('.account-modal-content h3')) {
    modal?.remove();
    accountCurrencyUI = null;
    modal = document.createElement('div');
    modal.id = 'account-modal';
    modal.className = 'account-modal';
    modal.hidden = true;
    modal.innerHTML = `<div class="account-modal-content">
      <button type="button" class="close-account-modal" aria-label="Cerrar" onclick="closeAccountModal()">×</button>
      <h3>♡ Nueva cuenta</h3>
      <label for="account-name">Nombre de la cuenta</label><input id="account-name" type="text" placeholder="Ej. Mi billetera">
      <label for="account-type">Tipo de cuenta</label><select id="account-type"><option value="wallet">Billetera</option><option value="bank">Cuenta bancaria</option><option value="digital">Billetera virtual</option><option value="savings">Ahorros</option><option value="other">Otra</option></select>
      <label for="account-currency-search">Moneda</label><input id="account-currency-search" type="search" placeholder="Buscar moneda..." autocomplete="off"><select id="account-currency" aria-label="Moneda"><option value="ARS">Peso argentino (ARS)</option></select>
      <label for="account-balance">Saldo inicial</label><input id="account-balance" type="number" min="0" step="any" placeholder="0,00">
      <label for="account-notes">Notas (opcional)</label><textarea id="account-notes" placeholder="Información adicional..."></textarea>
      <button type="button" onclick="addAccount()">Guardar cuenta</button></div>`;
  }
  if (modal.parentElement !== view) view.append(modal);
  modal.classList.add('account-modal');
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  const title = modal.querySelector('h3');
  title.id = title.id || 'account-modal-title';
  modal.setAttribute('aria-labelledby',title.id);
  const newButton = view.querySelector('.new-account-button');
  if (newButton) {
    newButton.type = 'button';
    newButton.onclick = () => openAccountModal();
  }
  return modal;
}

function openAccountModal() {
  const modal = ensureAccountModal();
  if (!modal) return;
  if (!modal.querySelector('#cdm-currency-picker') || !accountCurrencyUI) initializeCurrencyPickers();
  const editing = accounts.find(item => item.id === editingAccountId);
  resetAccountCurrencyPicker(editing ? (editing.currency || 'ARS') : profileDefaultCurrency());
  const balanceField = document.getElementById('account-balance');
  if (editing) balanceField.removeAttribute('min'); else balanceField.min = '0';
  const balanceLabel = document.querySelector('label[for="account-balance"]');
  if (balanceLabel) balanceLabel.textContent = editing ? 'Saldo actual (ajuste manual)' : 'Saldo inicial';
  modal.hidden = false;
  modal.style.setProperty('display','flex','important');
  modal.style.setProperty('position','fixed');
  modal.style.setProperty('inset','0');
  modal.style.setProperty('z-index','10001');
  modal.style.setProperty('visibility','visible');
  modal.querySelector('.account-modal-content').scrollTop = 0;
}

function closeAccountModal() {
  const modal = document.getElementById('account-modal');
  if (modal) {
    modal.hidden = true;
    modal.style.setProperty('display','none','important');
  }
  editingAccountId = null;
  resetAccountCurrencyPicker(currency);
  for (const id of ['account-name','account-balance','account-notes']) {
    const field = document.getElementById(id);
    if (field) field.value = '';
  }
  const title = modal?.querySelector('h3');
  if (title) title.textContent = '♡ Nueva cuenta';
}


// ======================================
// CREAR OBJETIVOS
// ======================================

function addGoal() {
  const name =
    document.getElementById('goalName').value.trim();

  const target =
    Number(document.getElementById('goalTarget').value);

  const saved =
    Number(document.getElementById('goalSaved').value || 0);

  if (!name ||
      !Number.isFinite(target) ||
      !Number.isFinite(saved) ||
      target <= 0 ||
      saved < 0 ||
      saved > target) {

    alert('Revisá los datos de tu objetivo.');
    return;
  }

  goals.push({ name, target, saved });

  saveData();

  document.getElementById('goalName').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalSaved').value = '';

  render();
}


// ======================================
// MOSTRAR OBJETIVOS
// ======================================

function renderGoals() {
  const container = document.getElementById('goals');

  container.innerHTML = '';

  if (goals.length === 0) {
    container.textContent =
      'Todavía no tenés objetivos.';
    return;
  }

  goals.forEach(goal => {
    const box = document.createElement('div');
    box.className = 'goal';

    const title = document.createElement('strong');
    title.textContent = goal.name;

    const amount = document.createElement('p');

    amount.textContent =
      money(goal.saved) + ' de ' + money(goal.target);

    const progress = document.createElement('div');
    progress.className = 'progress';

    const bar = document.createElement('span');

    bar.style.width =
      Math.min(100, goal.saved / goal.target * 100) + '%';

    progress.appendChild(bar);

    const button = document.createElement('button');
    button.className = 'main-button';
    button.textContent = '＋ Agregar ahorro';

    
button.onclick = () => {
  const value = Number(
    prompt('¿Cuánto querés agregar a tu ahorro?')
  );

  if (!Number.isFinite(value) || value <= 0) return;

  const previousSaved = goal.saved;

  goal.saved = Math.min(
    goal.target,
    goal.saved + value
  );

  const completed =
    previousSaved < goal.target &&
    goal.saved >= goal.target;

  saveData();
  render();

  if (completed) {
    const goalCelebrations = {
      Nathaniel: {
        image: serevathiaCompanionPortrait('Nathaniel', 'happy'),
        message: 'Has convertido tu propósito en realidad. No podría sentirme más orgulloso de ti. ♡'
      },
      Castiel: {
        image: serevathiaCompanionPortrait('Castiel', 'happy'),
        message: 'Lo lograste. Sabía que tenías carácter. Hoy puedes permitirte celebrar. ♡'
      },
      Kentin: {
        image: serevathiaCompanionPortrait('Kentin', 'happy'),
        message: '¡Tesoro encontrado! Alcanzaste tu meta. Esta aventura merece una celebración contigo. ♡'
      },
      Lysandro: {
        image: serevathiaCompanionPortrait('Lysandro', 'happy'),
        message: 'Lo que un día fue un deseo hoy se ha hecho realidad. Guarda este instante en tu memoria. ♡'
      },
      Armin: {
        image: serevathiaCompanionPortrait('Armin', 'happy'),
        message: 'Así que has cumplido tu objetivo. Tal vez el destino deba empezar a temerte un poco. ♡'
      }
    };

    const celebration =
      goalCelebrations[selectedCharacter] ||
      goalCelebrations.Nathaniel;

    document.getElementById('companion-image').src =
      celebration.image;

    document.getElementById('companion-message').textContent =
      personalizeCompanionMessage(celebration.message);
      // NOTIFICACIÓN DE OBJETIVO COMPLETADO ♡

const notificationIcon =
  document.getElementById('mood-notification-icon');

const notificationText =
  document.getElementById('mood-notification-text');

notificationIcon.textContent = '★';
notificationText.textContent =
  '¡Objetivo de ahorro completado! ♡';

document.getElementById('mood-notification').hidden = false;
  }
};


    box.append(title, amount, progress, button);

    container.appendChild(box);
  });
}


// ======================================
// INICIAR APLICACIÓN
// ======================================

// ======================================
// RECUPERACIÓN DE CONTRASEÑA (SUPABASE V2)
// ======================================
function initializePasswordRecovery() {
  const $ = id => document.getElementById(id);
  const auth = window.supabaseClient?.auth;
  const forgot = $('forgot-password-btn');
  const send = $('send-recovery-btn');
  const back = $('back-to-login-btn');
  const save = $('save-password-btn');
  if (!forgot || !send || !back || !save || !auth) return;
  const resetMessage = $('reset-password-message');
  const email = $('recovery-email');
  const recoveryMessage = $('recovery-message');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'main-button secondary auth-secondary';
  cancel.textContent = 'Volver al inicio de sesión';
  save.insertAdjacentElement('afterend', cancel);
  let busy = false;
  let changed = false;
  const openRequest = () => {
    email.value = $('auth-email').value.trim();
    recoveryMessage.textContent = '';
    showScreen('recovery');
    email.focus();
  };
  forgot.addEventListener('click', openRequest);
  back.addEventListener('click', () => {
    $('auth-email').value = email.value.trim();
    recoveryMessage.textContent = '';
    showScreen('auth');
  });
  send.addEventListener('click', async () => {
    if (busy) return;
    email.value = email.value.trim();
    if (!email.value || !email.checkValidity()) {
      recoveryMessage.textContent = 'Ingresa un correo electrónico válido.';
      return;
    }
    if (!['http:', 'https:'].includes(location.protocol)) {
      recoveryMessage.textContent = 'Abre CDM Finance desde Live Server o desde su sitio web.';
      return;
    }
    busy = true; send.disabled = true; back.disabled = true;
    recoveryMessage.textContent = 'Enviando enlace... ♡';
    try {
      const redirect = new URL(location.origin + location.pathname);
      redirect.searchParams.set('cdm_recovery', '1');
      const { error } = await auth.resetPasswordForEmail(email.value, { redirectTo: redirect.href });
      if (error) throw error;
      recoveryMessage.textContent = 'Si existe una cuenta con ese correo, recibirás un enlace. Revisa también el correo no deseado. ♡';
    } catch (error) {
      recoveryMessage.textContent = error?.status === 429 ? 'Se alcanzó el límite de envíos. Inténtalo más tarde.' : 'No se pudo enviar el enlace. Revisa tu conexión e inténtalo nuevamente.';
    } finally { busy = false; send.disabled = false; back.disabled = false; }
  });
  function showRecovery(session) {
    passwordRecoveryPending = true;
    passwordRecoveryUserId = session?.user?.id || null;
    currentUserId = null;
    changed = false;
    save.disabled = !passwordRecoveryUserId;
    $('new-password').value = $('confirm-new-password').value = '';
    resetMessage.textContent = passwordRecoveryUserId ? 'Elige una contraseña de al menos 8 caracteres. ♡' : 'No se pudo validar el enlace. Solicita uno nuevo.';
    showScreen('reset');
  }
  // No se invocan métodos async de Auth dentro del callback para evitar bloqueos.
  auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') showRecovery(session);
    if (event === 'SIGNED_OUT' && passwordRecoveryPending) {
      passwordRecoveryUserId = null;
      save.disabled = true;
    }
  });
  if (passwordRecoveryPending) {
    save.disabled = true;
    resetMessage.textContent = 'Verificando el enlace...';
    showScreen('reset');
    setTimeout(() => {
      if (passwordRecoveryPending && !passwordRecoveryUserId && !changed) resetMessage.textContent = 'No se pudo validar el enlace. Si caducó o ya se utilizó, solicita uno nuevo.';
    }, 4000);
  }
  async function returnToLogin(success) {
    // Cerrar la sesión de recuperación antes de mostrar el inicio de sesión.
    const { error } = await auth.signOut({ scope: 'local' });
    if (error) throw error;
    passwordRecoveryPending = false; passwordRecoveryUserId = null;
    currentUserId = null;
    const url = new URL(location.href);
    url.searchParams.delete('cdm_recovery');
    url.searchParams.delete('code');
    for (const key of ['error','error_code','error_description','type','token_hash']) url.searchParams.delete(key);
    url.hash = '';
    history.replaceState(null, '', url.href);
    $('new-password').value = $('confirm-new-password').value = $('auth-password').value = '';
    $('auth-message').textContent = success ? '¡Contraseña actualizada! Inicia sesión con tu nueva contraseña. ♡' : '';
    showScreen('auth');
  }
  cancel.addEventListener('click', async () => {
    if (busy) return;
    busy = true; cancel.disabled = true; save.disabled = true;
    try { await returnToLogin(changed); }
    catch (_) { resetMessage.textContent = 'No se pudo cerrar la sesión. Inténtalo nuevamente.'; }
    finally { busy = false; cancel.disabled = false; save.disabled = changed || !passwordRecoveryUserId; }
  });
  save.addEventListener('click', async () => {
    if (busy || changed || !passwordRecoveryUserId || !passwordRecoveryPending) return;
    const password = $('new-password').value;
    if (password.length < 8) { resetMessage.textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
    if (password !== $('confirm-new-password').value) { resetMessage.textContent = 'Las contraseñas no coinciden.'; return; }
    busy = true; save.disabled = true; cancel.disabled = true;
    try {
      const { data, error } = await auth.getSession();
      if (error || data?.session?.user?.id !== passwordRecoveryUserId) throw new Error('Sesión de recuperación no válida. Solicita otro enlace.');
      const result = await auth.updateUser({ password });
      if (result.error) throw result.error;
      changed = true;
      $('new-password').value = $('confirm-new-password').value = '';
      await returnToLogin(true);
    } catch (error) {
      resetMessage.textContent = changed ? 'Contraseña actualizada. Pulsa Volver al inicio de sesión para cerrar la sesión de recuperación.' : 'No se pudo actualizar la contraseña: ' + (error?.message || 'Inténtalo nuevamente.');
    } finally { busy = false; cancel.disabled = false; save.disabled = changed || !passwordRecoveryUserId; }
  });
}

async function initializeApp() {
  showScreen('auth');

  if (!window.supabaseClient) {
    document.getElementById('auth-message').textContent =
      'No se pudo conectar con Supabase. Revisá supabase.js.';
    return;
  }

  initializePasswordRecovery();
  if (!passwordRecoveryPending) await loadDataFromCloud();
}

initializeMovementUI();
initializeApp();
// TOCAR EL AVISO PARA VER AL COMPAÑERO ♡

document.getElementById('mood-notification')
  .addEventListener('click', () => {

    document.querySelector('.companion-card')
      .scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });

    document.getElementById('mood-notification').hidden = true;
  });
  
  // MENSAJES SORPRESA AUTOMÁTICOS ♡

function showSurpriseMessage() {
  if (!selectedCharacter || !currentUserId || !profileAllows("surprises")) return;
  if (window.cdmMemories?.maybeSurprise()) return;

  const messages = surpriseMessages[selectedCharacter];

  if (!messages || messages.length === 0) return;

  const availableMessages = messages.filter(
    message => message !== previousSurpriseMessage
  );

  const options = availableMessages.length
    ? availableMessages
    : messages;

  const randomIndex = Math.floor(Math.random() * options.length);
  const message = options[randomIndex];

  previousSurpriseMessage = message;

  // Expresión especial para los mensajes sorpresa propios de este archivo.
  // Los recuerdos coleccionables conservan su flujo independiente.
  const messageIndex = messages.indexOf(message);
  const expression = messageIndex === 1
    ? (selectedCharacter === 'Nathaniel' ? 'shy' : 'blush')
    : messageIndex === 0 ? 'blush' : 'normal';
  const portrait = document.getElementById('companion-image');
  const portraitPath = serevathiaCompanionPortrait(selectedCharacter, expression);
  if (portrait && portraitPath) portrait.src = portraitPath;

  document.getElementById('companion-message').textContent =
    personalizeCompanionMessage(message);

  document.getElementById('mood-notification-icon').textContent = '💌';

  document.getElementById('mood-notification-text').textContent =
    serevathiaCompanionName(selectedCharacter) + ' te ha enviado un mensaje';

  document.getElementById('mood-notification').hidden = false;
}

// MENSAJE CADA 90 MINUTOS ♡

setInterval(showSurpriseMessage, 90 * 60 * 1000);
// NAVEGACIÓN PRINCIPAL

function showView(view) {
  const views = [
    'finance-view',
    'business-view',
    'accounts-view',
    'debts-view',
    'share-view',
    'about-view'
  ];
  
  const viewIds = {
    home: 'finance-view',
    finance: 'finance-view',
    accounts: 'accounts-view',
    business: 'business-view',
    debts: 'debts-view',
    share: 'share-view',
    about: 'about-view'
  };
  
  // Ocultar todas las pantallas
  views.forEach(id => {
    const element = document.getElementById(id);
    if (element) element.hidden = true;
  });
  
  // Mostrar la pantalla seleccionada
  const selectedView = document.getElementById(viewIds[view]);
  
  if (selectedView) {
    selectedView.hidden = false;
  }
  
  // Actualizar navegación inferior
  document.getElementById('nav-finance')
    ?.classList.toggle('active', view === 'home' || view === 'finance');
  
  document.getElementById('nav-business')
    ?.classList.toggle('active', view === 'business');
  
  // Cerrar menú
  const menu = document.getElementById('main-menu');
  const toggle = document.getElementById('menu-toggle');
  
  if (menu) menu.classList.remove('open');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
  if (view === 'accounts') renderAccounts();
  if (view === 'finance') document.getElementById('dash-history')?.scrollIntoView({block:'start',behavior:'smooth'});
  if (view === 'home') window.scrollTo({top:0,behavior:'auto'});
}

// NAVEGACIÓN INFERIOR

document.getElementById('nav-finance').addEventListener('click', () => {
  showView('finance');
});

document.getElementById('nav-business').addEventListener('click', () => {
  showView('business');
});

// COMPARTIR APLICACIÓN

function shareApp() {
  const link = window.location.origin + window.location.pathname;
  
  if (navigator.share) {
    navigator.share({
      title: 'Otome Finance',
      text: '¡Descubre Otome Finance!',
      url: link
    });
  } else {
    copyInviteLink();
  }
}

function copyInviteLink() {
  const link = window.location.origin + window.location.pathname;
  
  navigator.clipboard.writeText(link)
    .then(() => alert('¡Enlace copiado!'))
    .catch(() => alert('No se pudo copiar el enlace.'));
}
// AGREGAR PRODUCTOS

function addProduct() {
  const name = document.getElementById('productName').value.trim();
  const cost = Number(document.getElementById('productCost').value);
  const price = Number(document.getElementById('productPrice').value);
  const stock = Number(document.getElementById('productStock').value);

  if (
    !name ||
    document.getElementById('productCost').value === '' ||
    document.getElementById('productPrice').value === '' ||
    document.getElementById('productStock').value === '' ||
    !Number.isFinite(cost) ||
    !Number.isFinite(price) ||
    !Number.isInteger(stock) ||
    cost < 0 ||
    price <= 0 ||
    stock < 0
  ) {
    alert('Completá correctamente todos los datos del producto.');
    return;
  }

  products.push({
    name,
    cost,
    price,
    stock
  });

  saveData();
  renderProducts();

  document.getElementById('productName').value = '';
  document.getElementById('productCost').value = '';
  document.getElementById('productPrice').value = '';
  document.getElementById('productStock').value = '';
}


// MOSTRAR PRODUCTOS

function renderProducts() {
  const container = document.getElementById('products');
  container.innerHTML = '';

  if (products.length === 0) {
    container.textContent = 'Todavía no agregaste productos. ♡';
    return;
  }

  products.forEach((product, index) => {
    const card = document.createElement('div');
    card.className = 'item';

    const info = document.createElement('div');

    const name = document.createElement('strong');
    name.textContent = product.name;

    const details = document.createElement('small');
    details.textContent =
      'Costo: ' + money(product.cost) +
      ' · Venta: ' + money(product.price) +
      ' · Ganancia por unidad: ' + money(product.price - product.cost) +
      ' · Stock: ' + product.stock;

    info.append(name, details);

    const deleteButton = document.createElement('button');
    deleteButton.textContent = '🗑️';
    deleteButton.className = 'delete-button';
    const sellButton = document.createElement('button');
sellButton.textContent = '🛍️ Vender';
sellButton.className = 'main-button';
const editButton = document.createElement('button');
editButton.textContent = '✏️ Editar';
editButton.className = 'main-button';

editButton.onclick = () => editProduct(index);

info.append(editButton);

sellButton.onclick = () => openSellProduct(index);

info.append(sellButton);

    deleteButton.onclick = () => {
      if (!confirm('¿Querés eliminar este producto?')) return;

      products.splice(index, 1);
      saveData();
      renderProducts();
    };

    card.append(info, deleteButton);
    container.appendChild(card);
  });
}
// REGISTRAR VENTA

// ABRIR VENTANA DE VENTA

function openSellProduct(index) {
  const product = products[index];
  
  sellingProductIndex = index;
  
  document.getElementById('sell-product-name').textContent =
    product.name;
  
  document.getElementById('sell-product-price').textContent =
    money(product.price);
  
  document.getElementById('sell-product-stock').textContent =
    product.stock;
  
  const quantityInput = document.getElementById('sell-product-quantity');
  
  quantityInput.value = 1;
  quantityInput.max = product.stock;
  
  calculateSaleTotal();
  
  document.getElementById('sell-product-modal').hidden = false;
}


// CALCULAR TOTAL Y GANANCIA

function calculateSaleTotal() {
  const product = products[sellingProductIndex];
  
  if (!product) return;
  
  const quantity = Number(
    document.getElementById('sell-product-quantity').value
  );
  
  const validQuantity =
    Number.isInteger(quantity) && quantity > 0 ?
    quantity :
    0;
  
  const total = product.price * validQuantity;
  const profit = (product.price - product.cost) * validQuantity;
  
  document.getElementById('sell-product-total').textContent =
    money(total);
  
  document.getElementById('sell-product-profit').textContent =
    money(profit);
}
// HISTORIAL DE VENTAS

function renderSalesHistory() {
  const container = document.getElementById('sales-history');
  container.innerHTML = '';

  if (sales.length === 0) {
    container.textContent = 'Todavía no realizaste ventas. ♡';
    return;
  }

  [...sales].reverse().forEach(sale => {
    const card = document.createElement('div');
    card.className = 'item';

    const info = document.createElement('div');

    const name = document.createElement('strong');
    name.textContent = sale.productName;

    const details = document.createElement('small');

    const date = new Date(sale.date).toLocaleString('es-AR');

    details.textContent =
      'Unidades: ' + sale.quantity +
      ' · Ingresos: ' + money(sale.revenue) +
      ' · Ganancia: ' + money(sale.profit) +
      ' · ' + date;

    info.append(name, details);
    card.append(info);
    container.appendChild(card);
  });
}
// RESUMEN DE RENDIMIENTO DEL NEGOCIO

function renderBusinessSummary() {

  const totalRevenue = sales.reduce(
    (total, sale) => total + sale.revenue, 0
  );

  const totalProfit = sales.reduce(
    (total, sale) => total + sale.profit, 0
  );

  const totalUnits = sales.reduce(
    (total, sale) => total + sale.quantity, 0
  );

  const totalStock = products.reduce(
    (total, product) => total + (product.cost * product.stock), 0
  );

  document.getElementById('business-revenue').textContent =
    money(totalRevenue);

  document.getElementById('business-profit').textContent =
    money(totalProfit);

  document.getElementById('business-units').textContent =
    totalUnits;

  document.getElementById('business-stock').textContent =
    money(totalStock);
}
// EDITAR PRODUCTOS

// ABRIR VENTANA DE EDICIÓN

function editProduct(index) {
  const product = products[index];

  editingProductIndex = index;

  document.getElementById('edit-product-name').value = product.name;
  document.getElementById('edit-product-cost').value = product.cost;
  document.getElementById('edit-product-price').value = product.price;
  document.getElementById('edit-product-stock').value = product.stock;

  calculateEditProfit();

  document.getElementById('edit-product-modal').hidden = false;
}


// CALCULAR GANANCIA EN TIEMPO REAL

function calculateEditProfit() {
  const cost = Number(document.getElementById('edit-product-cost').value);
  const price = Number(document.getElementById('edit-product-price').value);

  const profit = price - cost;

  document.getElementById('edit-product-profit').textContent =
    money(profit);
}


// GUARDAR CAMBIOS

function saveEditedProduct() {
  const product = products[editingProductIndex];

  const name = document.getElementById('edit-product-name').value.trim();
  const costValue = document.getElementById('edit-product-cost').value;
  const priceValue = document.getElementById('edit-product-price').value;
  const stockValue = document.getElementById('edit-product-stock').value;

  const cost = Number(costValue);
  const price = Number(priceValue);
  const stock = Number(stockValue);

  if (
    !product ||
    !name ||
    costValue === '' ||
    priceValue === '' ||
    stockValue === '' ||
    !Number.isFinite(cost) ||
    !Number.isFinite(price) ||
    !Number.isInteger(stock) ||
    cost < 0 ||
    price <= 0 ||
    stock < 0
  ) {
    alert('Revisá los datos ingresados.');
    return;
  }

  product.name = name;
  product.cost = cost;
  product.price = price;
  product.stock = stock;

  saveData();
  renderProducts();
  renderBusinessSummary();

  closeEditProduct();
}


// CERRAR VENTANA

function closeEditProduct() {
  document.getElementById('edit-product-modal').hidden = true;
  editingProductIndex = null;
}
// ACTUALIZAR GANANCIA AL EDITAR

document.getElementById('edit-product-cost')
  .addEventListener('input', calculateEditProfit);

document.getElementById('edit-product-price')
  .addEventListener('input', calculateEditProfit);
  
  // ACTUALIZAR CÁLCULOS DE VENTA

document.getElementById('sell-product-quantity')
  .addEventListener('input', calculateSaleTotal);
  // CONFIRMAR VENTA

function confirmProductSale() {
  const product = products[sellingProductIndex];

  if (!product) return;

  const quantityInput = document.getElementById('sell-product-quantity');
  const quantity = Number(quantityInput.value);

  if (
    quantityInput.value.trim() === '' ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    alert('Ingresá una cantidad válida.');
    return;
  }

  if (quantity > product.stock) {
    alert('No hay suficiente stock disponible.');
    return;
  }

  const revenue = product.price * quantity;
  const profit = (product.price - product.cost) * quantity;

  product.stock -= quantity;

  sales.push({
    productName: product.name,
    quantity,
    revenue,
    profit,
    date: new Date().toISOString()
  });

  saveData();
  renderProducts();
  renderSalesHistory();
  renderBusinessSummary();

    closeSellProduct();
  
  const companion =
  celebrationMessages[selectedCharacter] ||
  celebrationMessages.Nathaniel;
  
  document.getElementById('sale-character-image').src =
    companion.image;
  
  document.getElementById('sale-character-name').textContent =
    serevathiaCompanionName(celebrationMessages[selectedCharacter] ? selectedCharacter : 'Nathaniel');
  
  document.getElementById('sale-character-message').textContent =
    personalizeCompanionMessage(companion.message);
  
  document.getElementById('sale-success-profit').textContent =
    money(profit);
  
  document.getElementById('sale-success-modal').hidden = false;
}
// CERRAR FELICITACIÓN
function closeSaleSuccess() {
  document.getElementById('sale-success-modal').hidden = true;
}

// CERRAR VENTANA DE VENTA

function closeSellProduct() {
  document.getElementById('sell-product-modal').hidden = true;
  sellingProductIndex = null;
}
// REGISTRAR SERVICE WORKER ♡

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(registration => {
        console.log('Otome Finance está preparado ♡');
      })
      .catch(error => {
        console.error('Error al registrar el Service Worker:', error);
      });
  });
}
// ABRIR Y CERRAR MENÚ HAMBURGUESA

function toggleMenu() {
  const menu = document.getElementById('main-menu');
  const button = document.getElementById('menu-toggle');

  menu.classList.toggle('open');

  button.setAttribute(
    'aria-expanded',
    menu.classList.contains('open')
  );
}

// =================================
// OTOME FINANCE - RENDERIZAR CUENTAS
// =================================

function formatAccountMoney(amount, code) {
  const value = Number(amount) || 0;

  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: code
    }).format(value);
  } catch (error) {
    return `${code} ${value.toFixed(2)}`;
  }
}


// La lista de cuentas debe estar fuera del modal y dentro de su propia vista.
function ensureAccountList() {
  const view = document.getElementById('accounts-view');
  if (!view) return null;
  let list = document.getElementById('accounts-list');
  let wrapper = list?.closest('.accounts-list') || view.querySelector('.accounts-list');
  if (!wrapper || wrapper === list) {
    wrapper = document.createElement('div');
    wrapper.className = 'accounts-list';
  }
  if (!wrapper.querySelector('h3')) {
    const heading = document.createElement('h3');
    heading.textContent = 'Mis cuentas registradas';
    wrapper.prepend(heading);
  }
  if (!list) {
    list = document.createElement('div');
    list.id = 'accounts-list';
  }
  if (list.parentElement !== wrapper) wrapper.append(list);
  if (wrapper.parentElement !== view) view.append(wrapper);
  wrapper.hidden = false;
  list.hidden = false;
  wrapper.style.setProperty('display', 'block', 'important');
  list.style.setProperty('display', 'grid', 'important');
  return list;
}

function renderAccounts() {
  ensureAccountModal();
  const list = ensureAccountList();
  const totals = document.getElementById('accounts-totals');

  if (!list || !totals) return;

  list.replaceChildren();
  totals.replaceChildren();

  if (!Array.isArray(accounts) || accounts.length === 0) {
    const emptyList = document.createElement('p');
    emptyList.textContent = 'Todavía no tienes cuentas registradas.';
    list.appendChild(emptyList);

    const emptyTotals = document.createElement('p');
    emptyTotals.textContent = 'Tus saldos aparecerán aquí.';
    totals.appendChild(emptyTotals);

    return;
  }

  // Calcular subtotales por moneda
  const subtotals = {};

  accounts.forEach(account => {
    const code = account.currency || 'ARS';
    const balance = Number(account.balance) || 0;

    subtotals[code] = (subtotals[code] || 0) + balance;
  });

  Object.entries(subtotals).forEach(([code, amount]) => {
    const line = document.createElement('p');
    line.textContent = `${code}: ${formatAccountMoney(amount, code)}`;
    totals.appendChild(line);
  });

  const accountTypes = {
    wallet: 'Billetera',
    bank: 'Cuenta bancaria',
    digital: 'Billetera virtual',
    savings: 'Ahorros',
    other: 'Otra'
  };

  accounts.forEach(account => {
    const card = document.createElement('div');
    card.className = 'account-card';

    const name = document.createElement('h4');
    name.textContent = account.name || 'Cuenta sin nombre';

    const type = document.createElement('p');
    type.textContent = (accountTypes[account.type] || 'Cuenta') + ' · ' + (account.currency || 'ARS');

    const balance = document.createElement('p');
    balance.className = 'account-balance';
    balance.textContent = formatAccountMoney(
      account.balance,
      account.currency || 'ARS'
    );

    card.appendChild(name);
    card.appendChild(type);
    card.appendChild(balance);

    if (account.notes) {
      const notes = document.createElement('p');
      notes.textContent = account.notes;
      card.appendChild(notes);
    }

    // Botones de edición y eliminación
    const actions = document.createElement('div');
    actions.className = 'account-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = '✎ Editar';
    editButton.addEventListener('click', () => {
      editAccount(account.id);
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Eliminar';
    deleteButton.addEventListener('click', () => {
      deleteAccount(account.id);
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);
    card.appendChild(actions);

    list.appendChild(card);
  });
}

function editAccount(id) {
  const account = accounts.find(item => item.id === id);

  if (!account) {
    alert('No se encontró la cuenta.');
    return;
  }

  const form = ensureAccountModal();
  if (!form) return;
  if (!form.querySelector('#cdm-currency-picker') || !accountCurrencyUI) initializeCurrencyPickers();
  editingAccountId = id;

  document.getElementById('account-name').value = account.name || '';
  document.getElementById('account-type').value = account.type || 'wallet';
  resetAccountCurrencyPicker(account.currency || 'ARS');
  document.getElementById('account-balance').value = account.balance ?? 0;
  document.getElementById('account-notes').value = account.notes || '';

  const modal = document.getElementById('account-modal');
  modal.querySelector('h3').textContent = '♡ Editar cuenta';

  openAccountModal();
}

function deleteAccount(id) {
  const account = accounts.find(item => item.id === id);

  if (!account) {
    alert('No se encontró la cuenta.');
    return;
  }

  if (movements.some(item => item.accountId === id)) { alert('Esta cuenta tiene movimientos asociados. Primero desvincúlalos o elimínalos desde Finanzas.'); return; }
  const confirmation = confirm(
    `¿Estás seguro de que deseas eliminar la cuenta "${account.name}"? Esta acción no se puede deshacer.`
  );

  if (!confirmation) return;

  accounts = accounts.filter(item => item.id !== id);

  saveData();
  renderAccounts();
  refreshMovementFilters();
  renderMovementHistory();

  alert('La cuenta se eliminó correctamente.');
}
