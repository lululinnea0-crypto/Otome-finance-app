
// SEREVATHIA FINANCE - NOTIFICACIONES ♡

// CLAVES VAPID DE PRODUCCIÓN Y DESARROLLO

const VAPID_PROD_KEY =
  'BGRdvX8ZpFFcEJ6sdb6DOHDX3GfZaHIUFQjfuxEYtgE-vPFOQW-yrmEHuWrQbOPADPqQKjVqXhDd5Q3AtxPaD2Y';

const VAPID_DEV_KEY =
  'BF9rpssucWWfmQ6zC-IYhardGxVuHpCJLMlOwV5sUUXJ2mAym4Qv9AC1wSfPdRyrvVK6orklTz4ark4lX9Jow1U';

function getVapidPublicKey() {
  const url = window.supabaseClient.supabaseUrl;

  if (url === DEV_URL) {
    return VAPID_DEV_KEY;
  }

  if (url === PROD_URL) {
    return VAPID_PROD_KEY;
  }

  throw new Error('Entorno de Supabase desconocido.');
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = atob(base64);
  return Uint8Array.from(rawData, char => char.charCodeAt(0));
}

async function activateOtomeNotifications() {
  try {
    if (!('serviceWorker' in navigator) ||
        !('PushManager' in window)) {
      alert('Este navegador no admite notificaciones push.');
      return;
    }

    const { data: { session } } =
      await window.supabaseClient.auth.getSession();

    if (!session) {
      alert('Primero debes iniciar sesión.');
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      alert('Necesitas permitir las notificaciones.');
      return;
    }

    const registration = await navigator.serviceWorker.ready;

   const publicKey = getVapidPublicKey();
const newKey = urlBase64ToUint8Array(publicKey);

if (newKey.length !== 65 || newKey[0] !== 4) {
  throw new Error('Clave pública VAPID inválida.');
}

let subscription =
  await registration.pushManager.getSubscription();

if (subscription) {
  const oldKey = new Uint8Array(
    subscription.options.applicationServerKey || []
  );

  const sameKey =
    oldKey.length === newKey.length &&
    oldKey.every((value, index) => value === newKey[index]);

  if (!sameKey) {
    const oldEndpoint = subscription.endpoint;

    if (!(await subscription.unsubscribe())) {
      throw new Error('No se pudo renovar la suscripción.');
    }

    const { error } = await window.supabaseClient
      .from('push_subscriptions')
      .delete()
      .eq('user_id', session.user.id)
      .eq('endpoint', oldEndpoint);

    if (error) throw error;

    subscription = null;
  }
}

if (!subscription) {
  subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: newKey
  });
}

    const { error } = await window.supabaseClient
      .from('push_subscriptions')
      .upsert({
  user_id: session.user.id,
  endpoint: subscription.endpoint,
  subscription: subscription.toJSON(),
  character: typeof selectedCharacter !== 'undefined'
    ? selectedCharacter
    : null
}, {
        onConflict: 'user_id,endpoint'
      });

    if (error) throw error;

    alert('¡Notificaciones activadas! ♡');
  } catch (error) {
    console.error('Error al activar notificaciones:', error);
    alert('Error: ' + error.message);
  }
}

window.activateOtomeNotifications =
  activateOtomeNotifications;


// PRUEBA DE MENSAJE DE SEREVATHIA ♡
// Conservamos los identificadores y nombres de funciones anteriores para
// mantener la compatibilidad con index.html y las funciones de Supabase.

window.testOtomePush = async function () {
  try {
    const messages = {
      Nathaniel: 'Hasta los deberes de la corona pueden esperar un instante. Reserva un momento para descansar. ♡',
      Castiel: 'Eh, no tienes que resolverlo todo hoy. Hasta el mejor guerrero necesita una pausa. ♡',
      Kentin: '¡Toda aventura merece un descanso! Espero que hoy encuentres un pequeño motivo para sonreír. ♡',
      Lysandro: 'Que la serenidad de la luna te acompañe. Incluso en un día ocupado, mereces un instante de calma. ♡',
      Armin: 'El tiempo guarda secretos, pero no necesitas descubrirlos todos hoy. Permítete un momento de tranquilidad. ♡'
    };

    const character = typeof selectedCharacter !== 'undefined'
      ? selectedCharacter
      : null;

    if (!Object.prototype.hasOwnProperty.call(messages, character)) {
      alert('Primero debes elegir a tu compañero.');
      return;
    }

    const { data: { session }, error: sessionError } =
      await window.supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session) {
      alert('Primero debes iniciar sesión.');
      return;
    }

    const companionName = serevathiaCompanionName(character);
    const { data, error } =
      await window.supabaseClient.functions.invoke(
        'clever-endpoint',
        {
          body: {
            title: `${companionName} ♡`,
            body: messages[character],
            character: character
          }
        }
      );

    if (error) throw error;
    if (data?.error || data?.success === false) {
      throw new Error(data.error || 'El servidor no pudo enviar la notificación.');
    }

    if (typeof data?.sent === 'number' && data.sent === 0) {
      alert('El servidor no pudo enviar la notificación. Comprueba los permisos y vuelve a activar las notificaciones.');
    } else if (typeof data?.sent === 'number' && data.sent > 0) {
      alert(data.failed > 0
        ? 'El servidor envió la notificación a algunos dispositivos, pero otros fallaron.'
        : '¡Notificación enviada por el servidor! ♡');
    } else {
      alert('Solicitud de prueba enviada. Comprueba si recibiste la notificación.');
    }
  } catch (error) {
    console.error('Error al enviar la notificación de prueba:', error);
    alert('Error al enviar: ' + error.message);
  }
};
