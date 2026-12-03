
// OTOME FINANCE - NOTIFICACIONES ♡

const VAPID_PUBLIC_KEY =
  'BGRdvX8ZpFFcEJ6sdb6DOHDX3GfZaHIUFQjfuxEYtgE-vPFOQW-yrmEHuWrQbOPADPqQKjVqXhDd5Q3AtxPaD2Y';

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

    let subscription =
      await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey:
          urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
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


// PRUEBA DE MENSAJE OTOME ♡

window.testOtomePush = async function () {
  try {
    const messages = {
      Nathaniel: 'No olvides tomarte un descanso. Quiero que estés bien. ♡',

      Castiel: '¿Otra vez trabajando? No te esfuerces demasiado... aunque no pienso repetírtelo. ♡',

      Kentin: '¡Hola! Solo quería saber cómo estás. Espero que hoy tengas un día bonito. ♡',

      Lysandro: 'Incluso en los días más ocupados, recuerda reservar un momento para ti. ♡',

      Armin: '¡Hey! Pausa el modo trabajo un momento. ¡También necesitas recargar energía! 🎮♡'
    };

    const character = selectedCharacter;

    const personalMessage =
      messages[character] ||
      'Tu compañero tiene un mensaje especial para ti. ♡';

    const { data, error } =
      await window.supabaseClient.functions.invoke(
        'clever-endpoint',
        {
          body: {
            title: `${character} ♡`,
            body: personalMessage,
            character: character
          }
        }
      );

    if (error) throw error;

    alert('¡Mensaje enviado! ♡');
    console.log(data);

  } catch (error) {
    console.error(error);
    alert('Error al enviar: ' + error.message);
  }
};
