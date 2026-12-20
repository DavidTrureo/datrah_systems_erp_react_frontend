import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from '../api';

let listenersInitialized = false;

export async function initPushNotifications(onForegroundMessage?: (title: string, body: string) => void) {
  // Solo activar en Android nativo (FCM gratuito)
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return;
  }

  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('[FCM] Permiso de notificaciones denegado por el usuario.');
      return;
    }

    // Crear canal de alta prioridad para Android 8+
    await PushNotifications.createChannel({
      id: 'datrah_erp_alerts',
      name: 'Alertas Datrah Core ERP',
      description: 'Notificaciones de stock crítico y ventas en tiempo real',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
    });

    if (!listenersInitialized) {
      listenersInitialized = true;

      await PushNotifications.addListener('registration', async (token) => {
        try {
          await api.registrarFcmToken(token.value);
          console.info('[FCM] Token registrado correctamente en el backend.');
        } catch (err) {
          console.error('[FCM] Error guardando token en el backend:', err);
        }
      });

      await PushNotifications.addListener('registrationError', (error) => {
        console.error('[FCM] Error al registrar dispositivo en FCM:', error);
      });

      await PushNotifications.addListener('pushNotificationReceived', (notification) => {
        const title = notification.title || 'Datrah Core ERP';
        const body = notification.body || '';
        if (onForegroundMessage) {
          onForegroundMessage(title, body);
        }
      });
    }

    await PushNotifications.register();
  } catch (err) {
    console.error('[FCM] Error inicializando notificaciones push:', err);
  }
}
