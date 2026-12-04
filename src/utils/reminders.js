export const REMINDER_KEY = 'habit_tracker_a3_reminders_v1';

export const DEFAULT_REMINDER_SETTINGS = {
  enabled: false,
  time: '20:30',
  message: 'Time to fill your Habit Tracker wheel! 🎯',
  lastSentDate: '',
};

export function loadReminderSettings() {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_REMINDER_SETTINGS;
    return { ...DEFAULT_REMINDER_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings) {
  try {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Failed to save reminder settings:', err);
  }
}

export function isStandalonePWA() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export async function showHabitNotification({
  title = 'Habit Tracker Reminder',
  body = DEFAULT_REMINDER_SETTINGS.message,
} = {}) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: 'habit-tracker-daily-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: './icons/icon-192.png',
    });
    return true;
  } catch (err) {
    console.warn('Notification failed:', err);
    return false;
  }
}
