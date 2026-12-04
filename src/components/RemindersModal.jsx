import React, { useState } from 'react';
import {
  X,
  Bell,
  BellRing,
  Smartphone,
  Wifi,
  WifiOff,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { getPalette } from '../utils/themes';
import {
  useLiveClock,
  getTodayParts,
  getNextReminderInfo,
  formatTime24To12,
} from '../utils/dateTime';
import {
  isIOSDevice,
  isStandalonePWA,
  showHabitNotification,
} from '../utils/reminders';

export default function RemindersModal({
  isOpen,
  onClose,
  reminders,
  setReminders,
  isOnline,
  canInstall,
  onInstallApp,
  colorPalette = 'classic',
  todayDate = new Date(),
  onNotify,
}) {
  const [permState, setPermState] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const liveNow = useLiveClock(1000);

  if (!isOpen) return null;

  const activeNow = liveNow || todayDate;
  const todayInfo = getTodayParts(activeNow);
  const reminderInfo = getNextReminderInfo(reminders.time, reminders.lastSentDate, activeNow);
  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const standalone = isStandalonePWA();
  const isIOS = isIOSDevice();

  const handleToggleEnabled = async () => {
    if (!reminders.enabled) {
      if (typeof Notification === 'undefined') {
        onNotify?.({ text: 'Browser notifications are not supported in this browser.' });
        return;
      }
      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission();
        setPermState(perm);
      }
      if (perm === 'denied') {
        onNotify?.({
          text: 'Notifications are blocked in browser settings. Please allow them to enable reminders.',
        });
        return;
      }
      setReminders({ ...reminders, enabled: true });
      onNotify?.({ text: `Daily reminder set for ${reminders.time}` });
    } else {
      setReminders({ ...reminders, enabled: false });
      onNotify?.({ text: 'Daily reminder paused' });
    }
  };

  const handleTestNotification = async () => {
    if (typeof Notification === 'undefined') {
      onNotify?.({ text: 'Browser notifications are not supported here.' });
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
      setPermState(perm);
    }
    if (perm !== 'granted') {
      onNotify?.({ text: 'Please allow notifications first to send a test alert.' });
      return;
    }
    const ok = await showHabitNotification({
      title: 'Habit Tracker — Test Reminder',
      body: reminders.message || 'Time to fill your Habit Tracker wheel! 🎯',
    });
    if (ok) {
      onNotify?.({ text: 'Test notification sent!' });
    }
  };

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal pwa-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="PWA Install & Daily Reminders"
      >
        {/* Header */}
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <Smartphone className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                App Install & Daily Reminders
              </h2>
              <p className="archive-subtitle">
                Install on phone/desktop for offline access & daily alerts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="stats-close-btn"
            aria-label="Close App & Reminders"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="archive-body">
          {/* Card 1: Offline & Install PWA */}
          <div className="archive-creator-card">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <Wifi className="w-4 h-4" style={{ color: accentColor }} />
                ) : (
                  <WifiOff className="w-4 h-4" style={{ color: '#d97706' }} />
                )}
                <div>
                  <div className="archive-backup-title">
                    {isOnline ? 'Online · Offline Cache Active' : 'Offline Mode Active'}
                  </div>
                  <div className="archive-backup-sub">
                    Service Worker caches app & fonts locally so it works without internet
                  </div>
                </div>
              </div>
              <span
                className="archive-active-badge"
                style={{
                  color: isOnline ? accentColor : '#b45309',
                  backgroundColor: isOnline ? `${accentColor}1a` : 'rgba(217, 119, 6, 0.14)',
                }}
              >
                {isOnline ? '⚡ PWA Ready' : 'Offline'}
              </span>
            </div>

            {standalone ? (
              <div className="pwa-status-note">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <span>Running as an installed standalone App!</span>
              </div>
            ) : canInstall ? (
              <button
                type="button"
                onClick={async () => {
                  const accepted = await onInstallApp?.();
                  if (accepted) onClose();
                }}
                className="archive-create-btn w-full"
                style={{ backgroundColor: accentColor }}
              >
                <Download className="w-4 h-4" />
                <span>Install Habit Tracker as App</span>
              </button>
            ) : (
              <p className="vibes-hint" style={{ marginTop: 2 }}>
                {isIOS
                  ? 'iPhone / iPad Safari: Tap the Share button → "Add to Home Screen" to install.'
                  : 'Chrome / Edge: Click the Install App icon in the browser address bar (or browser menu → Install Habit Tracker).'}
              </p>
            )}
          </div>

          {/* Card 2: Daily Browser Reminders */}
          <div className="archive-creator-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4" style={{ color: accentColor }} />
                <div>
                  <div className="archive-backup-title">Daily Check-In Reminder</div>
                  <div className="archive-backup-sub">
                    Permission: <strong>{permState}</strong>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleEnabled}
                className={`pwa-toggle-btn ${reminders.enabled ? 'is-on' : ''}`}
                style={
                  reminders.enabled
                    ? { backgroundColor: accentColor, borderColor: accentColor, color: '#fff' }
                    : undefined
                }
              >
                {reminders.enabled ? 'Enabled ✓' : 'Enable'}
              </button>
            </div>

            <div className="pwa-reminder-fields">
              <div>
                <label className="vibes-label block mb-1" htmlFor="rem-time-input">
                  Reminder Time
                </label>
                <input
                  id="rem-time-input"
                  type="time"
                  value={reminders.time}
                  onChange={(e) => setReminders({ ...reminders, time: e.target.value })}
                  className="story-tagline-input"
                />
              </div>
              <div>
                <label className="vibes-label block mb-1" htmlFor="rem-msg-input">
                  Notification Message
                </label>
                <input
                  id="rem-msg-input"
                  type="text"
                  maxLength={80}
                  value={reminders.message}
                  onChange={(e) => setReminders({ ...reminders, message: e.target.value })}
                  className="story-tagline-input"
                  placeholder="Time to fill your Habit Tracker wheel!"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="vibes-hint" style={{ lineHeight: 1.45 }}>
                <div>
                  Live clock: <strong>{todayInfo.shortDateLabel} · {todayInfo.timeWithSeconds}</strong>
                </div>
                <div>
                  {reminders.enabled
                    ? reminderInfo.statusLabel
                    : `Daily alert at ${formatTime24To12(reminders.time)} while app/tab is open.`}
                </div>
              </div>
              <button
                type="button"
                onClick={handleTestNotification}
                className="tb-btn"
              >
                <BellRing className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Send Test Alert</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
