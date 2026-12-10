import React, { useRef } from 'react';
import {
  X,
  SlidersHorizontal,
  Download,
  Upload,
  Cloud,
  Bell,
  Sparkles,
  Smartphone,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  DESK_THEMES,
  FONT_STYLES,
  getPalette,
} from '../utils/themes';

export default function SettingsModal({
  isOpen,
  onClose,
  prefs,
  setPrefs,
  cloudUser,
  canInstall,
  onInstallApp,
  onOpenSync,
  onOpenReminders,
  onExportBackup,
  onRestoreBackup,
  onReplayOnboarding,
}) {
  const fileRef = useRef(null);

  if (!isOpen) return null;

  const activePalette = getPalette(prefs?.colorPalette || 'classic');
  const accentColor = activePalette.themeColors.tealBanner;

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal pwa-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Studio Settings"
      >
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">Studio Settings</h2>
              <p className="archive-subtitle">
                Themes, palettes, audio, haptics, cloud sync &amp; backups
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="stats-close-btn"
            aria-label="Close Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="archive-body">
          {/* Appearance */}
          <div className="archive-creator-card">
            <div className="vibes-label mb-2">Desk Theme &amp; Color Palette</div>
            <div className="flex gap-1.5 flex-wrap mb-2.5">
              {Object.values(DESK_THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, deskTheme: t.id }))}
                  className={`tb-btn ${prefs.deskTheme === t.id ? 'is-active-pill' : ''}`}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {Object.values(COLOR_PALETTES).map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, colorPalette: pal.id }))}
                  className={`tb-btn ${prefs.colorPalette === pal.id ? 'is-active-pill' : ''}`}
                >
                  <span>{pal.emoji}</span>
                  <span>{pal.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Pen Font & Feedback */}
          <div className="archive-creator-card">
            <div className="vibes-label mb-2">Pen Font, Sound &amp; Haptics</div>
            <div className="flex gap-1.5 flex-wrap mb-3">
              {Object.values(FONT_STYLES).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, fontStyle: f.id }))}
                  className={`tb-btn ${prefs.fontStyle === f.id ? 'is-active-pill' : ''}`}
                >
                  <span>{f.emoji}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <label className="focus-autotick-label">
                <input
                  type="checkbox"
                  checked={prefs.soundEnabled !== false}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, soundEnabled: e.target.checked }))
                  }
                />
                <span>Pen &amp; Celebration Sounds</span>
              </label>
              <label className="focus-autotick-label">
                <input
                  type="checkbox"
                  checked={prefs.hapticsEnabled !== false}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, hapticsEnabled: e.target.checked }))
                  }
                />
                <span>Mobile Haptics (Vibrate)</span>
              </label>
            </div>
          </div>

          {/* Sync, Reminders, Backup & Onboarding */}
          <div className="archive-creator-card">
            <div className="vibes-label mb-2">Sync, Reminders &amp; Backup</div>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSync?.();
                }}
                className="tb-btn"
              >
                <Cloud className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>{cloudUser ? `Sync (${cloudUser.email})` : 'Cloud Sync'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReminders?.();
                }}
                className="tb-btn"
              >
                <Bell className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Reminders</span>
              </button>
              <button type="button" onClick={onExportBackup} className="tb-btn">
                <Download className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="tb-btn"
              >
                <Upload className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Restore JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayOnboarding?.();
                }}
                className="tb-btn"
              >
                <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Setup Guide</span>
              </button>
              {canInstall && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="tb-btn tb-install-btn"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Install App</span>
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden-file-input"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    onRestoreBackup?.(String(reader.result || ''), 'replace');
                    onClose();
                  };
                  reader.readAsText(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
