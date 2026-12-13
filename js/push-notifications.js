// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Web Push Notifications

const VAPID_PUBLIC_KEY = 'BDpoYD9azs5I8SHt23Gx8BMJ6d2q1ghIluak4flDh7a2lfKIS_3tn9QFh8gaQQeG4kTYYnEl5e3S1btbH1hbNQs';
const PUSH_SUBSCRIPTION_KEY = 'gasolineras_push_subscription';

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('Browser does not support notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    console.log('Notification permission already granted');
    return true;
  }

  if (Notification.permission === 'denied') {
    logPushEvent('Permission', 'denied');
    console.warn('Notification permission denied by user');
    return false;
  }

  // Request permission
  const permission = await Notification.requestPermission();
  const ok = permission === 'granted';
  logPushEvent('Permission', ok ? 'granted' : permission);
  return ok;
}

async function subscribeUserToPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn('Push notifications not supported');
    return false;
  }

  try {
    const permission = await requestNotificationPermission();
    if (!permission) return false;

    const registration = await navigator.serviceWorker.ready;
    
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });

    // Save subscription to localStorage
    localStorage.setItem(PUSH_SUBSCRIPTION_KEY, JSON.stringify(subscription));

    let p256dhStr = 'N/A', authStr = 'N/A';
    try {
      const p256dh = subscription.getKey('p256dh');
      const auth = subscription.getKey('auth');
      if (p256dh) p256dhStr = Array.from(new Uint8Array(p256dh)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('') + '…';
      // El secreto auth NUNCA se registra entero: con endpoint + auth + p256dh
      // cualquiera podría enviar notificaciones a este navegador. El endpoint es
      // una URL-capacidad, así que también se recorta.
      if (auth) authStr = Array.from(new Uint8Array(auth)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('') + '…';
    } catch(e) {}
    logPushEvent('Subscribe', 'éxito — endpoint: ' + subscription.endpoint.slice(0, 48) + '… | p256dh: ' + p256dhStr + ' | auth: ' + authStr + ' | userVisibleOnly: true');
    console.log('User subscribed to push notifications (endpoint y claves omitidos del log)');
    return true;
  } catch (error) {
    logPushEvent('Subscribe', 'error: ' + error.message);
    console.error('Error subscribing to push notifications:', error);
    return false;
  }
}

async function unsubscribeUserFromPush() {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {
      await subscription.unsubscribe();
      localStorage.removeItem(PUSH_SUBSCRIPTION_KEY);
    }
    // Unregister periodic sync
    try {
      if ('periodicSync' in registration) {
        const tags = await registration.periodicSync.getTags();
        if (tags.includes('check-favorite-prices')) {
          await registration.periodicSync.unregister('check-favorite-prices');
          logPushEvent('PeriodicSync', 'desregistrado');
        }
      }
    } catch (e) {
      console.warn('Could not unregister periodicSync:', e.message);
    }
    logPushEvent('Unsubscribe', 'éxito');
    console.log('User unsubscribed from push notifications');
    return true;
  } catch (error) {
    logPushEvent('Unsubscribe', 'error: ' + error.message);
    console.error('Error unsubscribing from push notifications:', error);
    return false;
  }
}

function getPushSubscription() {
  try {
    const subJson = localStorage.getItem(PUSH_SUBSCRIPTION_KEY);
    return subJson ? JSON.parse(subJson) : null;
  } catch (e) { return null; }
}

function isPushSubscribed() {
  return getPushSubscription() !== null;
}

// La suscripción de verdad vive en el navegador; localStorage es solo un
// espejo para pintar la UI sin esperar. Si el usuario la revoca desde los
// ajustes de Chrome, el espejo se queda mintiendo y la app cree que sigue
// suscrita. Devuelve { known, sub }: `known:false` cuando no se puede decidir
// (file://, sin registro de SW o navegador sin Push) y entonces no se toca nada.
async function readBrowserPushSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { known: false, sub: null };
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return { known: false, sub: null };
    const sub = await reg.pushManager.getSubscription();
    return { known: true, sub };
  } catch (e) {
    return { known: false, sub: null };
  }
}

const PUSH_LOG_RING = (typeof createRingLog === 'function') ? createRingLog(30) : (() => {
  const arr = [];
  return { push(v){ arr.push(v); if (arr.length>30) arr.shift(); return arr.slice(); }, clear(){ arr.length=0; }, all(){ return arr.slice(); } };
})();

function logPushEvent(event, detail) {
  PUSH_LOG_RING.push({
    time: formatLogTime(),
    event,
    detail
  });
  try { localStorage.setItem('gasolineras_push_log', JSON.stringify(PUSH_LOG_RING.all())); } catch(e) {}
  renderPushLog();
}

function renderPushLog() {
  const el = document.getElementById('pushLogEntries');
  if (!el) return;
  if (!PUSH_LOG_RING.all().length) {
    el.innerHTML = '<span style="color:#999">Sin eventos registrados</span>';
    return;
  }
  el.innerHTML = PUSH_LOG_RING.all().slice().reverse().map(l =>
    `<div style="margin-bottom:0.1rem">${escapeHtml(l.time)} <b>${escapeHtml(l.event)}</b> ${escapeHtml(l.detail)}</div>`
  ).join('');
}

function clearPushLog() {
  PUSH_LOG_RING.clear();
  try { localStorage.removeItem('gasolineras_push_log'); } catch(e) {}
  renderPushLog();
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}
