
// ======================================
// OTOME FINANCE ♡
// ======================================

// DATOS DE LA APLICACIÓN

let movements = [];
let goals = [];
let products = [];
let sales = [];
let editingProductIndex = null;
let sellingProductIndex = null;

let previousCompanionMood = null;
// MENSAJES SORPRESA DE LOS PERSONAJES ♡

const surpriseMessages = {
  Nathaniel: [
    '¿Cómo va tu día? Espero que estés cuidando de ti. ♡',
    'No olvides que cada pequeño esfuerzo cuenta.',
    'Estoy seguro de que vas a conseguir todo lo que te propongas.',
    '¿Ya descansaste un poquito?, necesito que le digas a castiel que firme su justificante de ausencia.'
  ],
  
  Castiel: [
    '¿Qué pasa tabla de planchar? ¿Me extrañabas? No es que me importe... ',
    'Espero que hoy no hayas gastado todo en tonterías.',
    'No está nada mal lo que estás consiguiendo. Sigue así.',
    'Dejá de preocuparte tanto. Vas a encontrar la manera.'
  ],
  
  Kentin: [
    '¡Hola! ¿Cómo estás hoy?. esta noche ire a Moondance',
    '¡No te rindas! Estoy aqui para acompañarte.',
    'Cada pequeño ahorro nos acerca a nuestra meta. ♡',
    '¡Recuerda que también tienes que cuidarte!'
  ],
  
  Lysandro: [
    '¿haz visto mi libreta?',
    'La paciencia es una virtud que siempre da frutos. ♡',
    'Espero que encuentres un momento de paz hoy.',
    'Los sueños también se construyen con pequeños pasos.'
  ],
  
  Armin: [
    '¿Qué tal? ¿Ya hiciste tus misiones de hoy?',
    '¡No gastes todas tus monedas antes del próximo nivel!',
    'Hoy podría ser un buen día para desbloquear un logro.',
    'Si ahorrar fuera un videojuego, ya estarías subiendo de nivel. 🎮'
  ]
};;
let previousSurpriseMessage = null;
// FELICITACIONES PERSONALIZADAS ♡
const celebrationMessages = {
  Nathaniel: {
    image: 'images/nathanielfeliz.png',
    message: '¡Lo has logrado! Sabía que podías hacerlo. Estoy muy orgulloso de ti. ♡'
  },
  Castiel: {
    image: 'images/castielfeliz.png',
    message: 'Nada mal, ¿eh? Parece que tu negocio está creciendo. ¡Bien hecho!'
  },
  Kentin: {
    image: 'images/kentinfeliz.png',
    message: '¡Qué alegría! Todo tu esfuerzo está dando frutos. ¡Sigue así! ♡'
  },
  Lysandro: {
    image: 'images/lysandrofeliz.png',
    message: 'Cada pequeño logro construye algo hermoso. Me alegra verte crecer.'
  },
  Armin: {
    image: 'images/arminfeliz.png',
    message: '¡Level up! Otra venta conseguida. ¡Tu emprendimiento va genial! ♡'
  }
};
let selectedCharacter = null;
let currency = 'ARS';
let currentUserId = null;


// ======================================
// CONTROL DE PANTALLAS
// ======================================

function showScreen(screen) {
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
  try {
    const { data: { session }, error: sessionError } =
    await window.supabaseClient.auth.getSession();
    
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
    
    if (error) throw error;
    
    if (!data || !data.data) {
      movements = [];
      goals = [];
      products = [];
      selectedCharacter = null;
      currency = 'ARS';
      
      showScreen('character');
      return;
    }
    
    const cloudData = data.data;
    
    movements = Array.isArray(cloudData.movements) ?
      cloudData.movements : [];
    
    goals = Array.isArray(cloudData.goals) ?
      cloudData.goals : [];
    
    products = Array.isArray(cloudData.products) ?
      cloudData.products : [];
      
    sales = Array.isArray(cloudData.sales)
  ? cloudData.sales : [];
  
    selectedCharacter = cloudData.character || null;
    currency = cloudData.currency || 'ARS';
    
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
      selectedCharacter + ' te acompañará en esta aventura 💗';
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
// FORMATO DE DINERO
// ======================================

function money(value) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 2
  }).format(value);
}


// ======================================
// CAMBIAR MONEDA
// ======================================

document.getElementById('currency').addEventListener(
  'change',
  event => {
    currency = event.target.value;
    saveData();
    render();
  }
);


// ======================================
// REGISTRAR INGRESOS Y GASTOS
// ======================================


function addMovement(type) {
  const amount =
    Number(document.getElementById('amount').value);

  const description =
    document.getElementById('description').value.trim();

  const category =
    document.getElementById('category').value;

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !description ||
    !category
  ) {
    alert('Completá el importe, la descripción y la categoría.');
    return;
  }

  movements.push({
    amount,
    description,
    category,
    type,
    date: new Date().toLocaleDateString('es-AR')
  });

  saveData();
  render();

  document.getElementById('amount').value = '';
  document.getElementById('description').value = '';
  document.getElementById('category').value = '';
}



// ======================================
// MOSTRAR ECONOMÍA
// ======================================


function render() {

  

const companions = {
  Nathaniel: {
    image: 'images/nathaniel.png',
    angryImage: 'images/nathanielenojado.png',
    happyImage: 'images/nathanielfeliz.png',
    message: 'Con organización y constancia, vamos a alcanzar cada una de tus metas. ♡',
    angryMessage: '¿Tus gastos superaron tus ingresos? Tenemos que hablar seriamente sobre tus prioridades.',
    happyMessage: '¡Lo estamos haciendo muy bien! Estoy orgulloso de cómo estás cuidando tus finanzas. ♡'
  },

  Castiel: {
    image: 'images/castiel.png',
    angryImage: 'images/castielenojado.png',
    happyImage: 'images/castielfeliz.png',
    message: 'No pienso dejar que abandones tus sueños. ¡Vamos a por todo! ♡',
    angryMessage: 'Vaya, parece que tu tarjeta tiene más libertad que tú. ¿Pensaste en las consecuencias?',
    happyMessage: 'Mirá quién está haciendo las cosas bien. No está nada mal, ¿eh? ♡'
  },

  Kentin: {
    image: 'images/kentin.png',
    angryImage: 'images/kentinenojado.png',
    happyImage: 'images/kentinfeliz.png',
    message: '¡Estoy acá para apoyarte! Cada pequeño ahorro cuenta. ♡',
    angryMessage: '¡Espera! ¿Estamos gastando más de lo que ganamos? Tenemos que organizarnos.',
    happyMessage: '¡Lo estás haciendo genial! Cada esfuerzo está dando resultados. ¡Sigamos así! ♡'
  },

  Lysandro: {
    image: 'images/lysandro.png',
    angryImage: 'images/lysandroenojado.png',
    happyImage: 'images/lysandrofeliz.png',
    message: 'Cada paso que damos nos acerca a un futuro lleno de posibilidades. ♡',
    angryMessage: 'Incluso los pequeños gastos pueden convertirse en grandes tormentas. Debemos ser prudentes.',
    happyMessage: 'Es hermoso contemplar cómo tus esfuerzos comienzan a dar frutos. ♡'
  },

  Armin: {
    image: 'images/armin.png',
    angryImage: 'images/arminenojado.png',
    happyImage: 'images/arminfeliz.png',
    message: '¡A jugar en serio! Vamos a convertir esos objetivos en logros. ♡',
    angryMessage: '¡¿Otra compra innecesaria?! Tenemos que controlar esos gastos... Aunque esa edición deluxe estaba en oferta.',
    happyMessage: '¡Achievement desbloqueado! Finanzas en modo experto. ¡Esto merece una celebración! 🎮'
  }
};


  const companion = companions[selectedCharacter];

  if (companion) {
    document.getElementById('companion-image').src = companion.image;
    document.getElementById('companion-name').textContent = selectedCharacter;
    document.getElementById('companion-message').textContent = companion.message;
    
    const hour = new Date().getHours();

    let greeting = '¡Buenas noches! 🌙';

    if (hour >= 6 && hour < 12) {
      greeting = '¡Buenos días! ☀️';
    } else if (hour >= 12 && hour < 20) {
      greeting = '¡Buenas tardes! 🌸';
    }

    document.getElementById('companion-message').textContent =
      greeting + ' ' + companion.message;

  }

  let income = 0;
  let expenses = 0;


  movements.forEach(item => {
    if (item.type === 'income') {
      income += item.amount;
    } else {
      expenses += item.amount;
    }
  });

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
    greeting + ' ' + characterMessage;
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
  document.getElementById('currency').value = currency;

  // HISTORIAL

  const history = document.getElementById('history');

  history.innerHTML = '';

  if (movements.length === 0) {
    history.textContent =
      'Todavía no hay movimientos.';
  }

  
  
movements.slice().reverse().forEach(item => {
    const row = document.createElement('div');
    row.className = 'item';

    const info = document.createElement('span');

    const icon = document.createElement('strong');
    icon.textContent = item.type === 'income' ? '＋ ' : '－ ';
    icon.style.marginRight = '5px';

    info.appendChild(icon);

    const description = document.createElement('span');
    description.textContent = item.description;
    info.appendChild(description);

    const category = document.createElement('small');
    category.textContent = '📁 ' + (item.category || 'Sin categoría');
    info.appendChild(category);

    const date = document.createElement('small');
    date.textContent = item.date;
    info.appendChild(date);

    const actions = document.createElement('div');

    const value = document.createElement('strong');
    value.textContent =
      (item.type === 'income' ? '+ ' : '- ') +
      money(item.amount);

    value.className =
      item.type === 'income' ? 'green' : 'red';

    const deleteButton = document.createElement('button');
    deleteButton.textContent = '🗑️';
    deleteButton.className = 'delete-button';

    deleteButton.onclick = () => {
      if (!confirm('¿Querés eliminar este movimiento?')) return;

      const index = movements.indexOf(item);

      if (index !== -1) {
        movements.splice(index, 1);
      }

      saveData();
      render();
    };

    actions.append(value, deleteButton);
    row.append(info, actions);

    history.appendChild(row);
});



    renderGoals();
  renderProducts();
  renderSalesHistory();
  renderBusinessSummary();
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
        image: 'images/nathanielfeliz.png',
        message: '¡Lo conseguimos! Has trabajado mucho para llegar hasta aquí. Estoy muy orgulloso de ti. ♡'
      },
      Castiel: {
        image: 'images/castielfeliz.png',
        message: 'Vaya, lo lograste. Parece que cuando te lo propones puedes conseguir cualquier cosa. ¡Bien hecho!'
      },
      Kentin: {
        image: 'images/kentinfeliz.png',
        message: '¡¡¡LO CONSEGUIMOS!!! Sabía que podías hacerlo. ¡Estoy muy feliz por ti! ♡'
      },
      Lysandro: {
        image: 'images/lysandrofeliz.png',
        message: 'Un sueño que parecía lejano hoy se ha convertido en realidad. Disfruta este hermoso logro. ♡'
      },
      Armin: {
        image: 'images/arminfeliz.png',
        message: '¡ACHIEVEMENT DESBLOQUEADO! Meta completada al 100 %. ¡Sos una leyenda! 🎮'
      }
    };

    const celebration =
      goalCelebrations[selectedCharacter] ||
      goalCelebrations.Nathaniel;

    document.getElementById('companion-image').src =
      celebration.image;

    document.getElementById('companion-message').textContent =
      celebration.message;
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

async function initializeApp() {
  showScreen('auth');

  if (!window.supabaseClient) {
    document.getElementById('auth-message').textContent =
      'No se pudo conectar con Supabase. Revisá supabase.js.';
    return;
  }

  await loadDataFromCloud();
}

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
  if (!selectedCharacter || !currentUserId) return;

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

  document.getElementById('companion-message').textContent =
    message;

  document.getElementById('mood-notification-icon').textContent = '💌';

  document.getElementById('mood-notification-text').textContent =
    selectedCharacter + ' te ha enviado un mensaje';

  document.getElementById('mood-notification').hidden = false;
}

// MENSAJE CADA 90 MINUTOS ♡

setInterval(showSurpriseMessage, 90 * 60 * 1000);
// NAVEGACIÓN PRINCIPAL

function showView(view) {
  const views = {
    home: 'finance-view',
    finance: 'finance-view',
    accounts: 'accounts-view',
    business: 'business-view',
    debts: 'debts-view',
    share: 'share-view',
    about: 'about-view'
  };
  
  Object.values(views).forEach(id => {
    document.getElementById(id).hidden = true;
  });
  
  const selectedView = document.getElementById(views[view]);
  
  if (selectedView) {
    selectedView.hidden = false;
  }
  
  document.querySelectorAll('#main-menu button').forEach(button => {
    button.classList.remove('active');
  });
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
    selectedCharacter;
  
  document.getElementById('sale-character-message').textContent =
    companion.message;
  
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