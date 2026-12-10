import React, { useState } from 'react';
import {
  X,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Mail,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import { getPalette } from '../utils/themes';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';
import { formatRelativeTimestamp } from '../utils/dateTime';

export default function AccountSyncModal({
  isOpen,
  onClose,
  user,
  syncStatus = 'idle',
  syncError = '',
  lastSyncAt = '',
  isOnline = true,
  colorPalette = 'classic',
  todayDate = new Date(),
  onPushSync,
  onPullSync,
  onSignOut,
  onNotify,
}) {
  const [email, setEmail] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [magicSent, setMagicSent] = useState(false);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;

  const handleGoogleSignIn = async () => {
    if (!supabase) return;
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    if (error) {
      setAuthBusy(false);
      onNotify?.({ text: `Google sign-in failed: ${error.message}` });
    }
  };

  const handleMagicLink = async (e) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    setAuthBusy(false);
    if (error) {
      onNotify?.({ text: `Sign-in failed: ${error.message}` });
    } else {
      setMagicSent(true);
      onNotify?.({ text: `Magic login link sent to ${email.trim()}` });
    }
  };

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal pwa-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Cloud Sync & Account"
      >
        {/* Header */}
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              {isOnline ? (
                <Cloud className="w-4 h-4" style={{ color: accentColor }} />
              ) : (
                <CloudOff className="w-4 h-4" style={{ color: '#d97706' }} />
              )}
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                Cloud Sync & Account
              </h2>
              <p className="archive-subtitle">
                Sync habits, tasks & themes across Laptop & Mobile (Offline-first)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="stats-close-btn"
            aria-label="Close Cloud Sync"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="archive-body">
          {!isSupabaseConfigured ? (
            <div className="archive-creator-card">
              <div className="archive-backup-title">Supabase Setup Needed</div>
              <p className="archive-backup-sub" style={{ marginTop: 4, lineHeight: 1.5 }}>
                Your app works 100% offline right now. To enable cross-device Cloud Sync:
              </p>
              <ol className="sync-setup-list">
                <li>
                  Run <code>supabase_schema.sql</code> in your Supabase Dashboard →{' '}
                  <strong>SQL Editor</strong>.
                </li>
                <li>
                  Copy your <strong>Project URL</strong> and <strong>Anon Public Key</strong> into{' '}
                  <code>.env</code> as <code>VITE_SUPABASE_URL</code> &amp;{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code>.
                </li>
                <li>
                  Restart the dev server (or rebuild) and sign in here!
                </li>
              </ol>
            </div>
          ) : !user ? (
            <>
              <div className="archive-creator-card">
                <div className="archive-backup-title">Sign in to Sync Across Devices</div>
                <p className="archive-backup-sub" style={{ marginTop: 2 }}>
                  Your local habits &amp; tasks stay safe on this device even when offline.
                </p>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authBusy || !isOnline}
                  className="archive-create-btn w-full"
                  style={{ backgroundColor: accentColor, marginTop: 10 }}
                >
                  <span>Continue with Google</span>
                </button>
              </div>

              <form onSubmit={handleMagicLink} className="archive-creator-card">
                <label className="vibes-label block mb-1" htmlFor="sync-email-input">
                  Or sign in with Email Magic Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="sync-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="story-tagline-input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={authBusy || !isOnline}
                    className="tb-btn"
                  >
                    <Mail className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span>{magicSent ? 'Sent' : 'Send Link'}</span>
                  </button>
                </div>
                {magicSent && (
                  <p className="vibes-hint" style={{ marginTop: 6, color: accentColor }}>
                    Check your inbox and click the login link to connect this device.
                  </p>
                )}
              </form>
            </>
          ) : (
            <div className="archive-creator-card">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <div className="archive-backup-title truncate">{user.email}</div>
                  <div className="archive-backup-sub">
                    {lastSyncAt
                      ? `Last synced: ${formatRelativeTimestamp(lastSyncAt, todayDate)}`
                      : 'Connected · Ready to sync'}
                  </div>
                </div>
                <span
                  className="archive-active-badge"
                  style={{
                    color: syncStatus === 'error' ? '#b91c1c' : accentColor,
                    backgroundColor:
                      syncStatus === 'error'
                        ? 'rgba(185, 28, 28, 0.12)'
                        : `${accentColor}1a`,
                  }}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {!isOnline
                      ? 'Offline'
                      : syncStatus === 'syncing'
                      ? 'Syncing...'
                      : syncStatus === 'error'
                      ? 'Sync Error'
                      : 'Synced'}
                  </span>
                </span>
              </div>

              {syncStatus === 'error' && syncError && (
                <p
                  className="vibes-hint"
                  style={{ marginTop: 8, color: '#b91c1c', fontWeight: 600 }}
                >
                  Error: {syncError}
                </p>
              )}

              <div className="archive-backup-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  onClick={onPushSync}
                  disabled={!isOnline || syncStatus === 'syncing'}
                  className="archive-backup-btn"
                >
                  <Upload className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>Push Local → Cloud</span>
                </button>
                <button
                  type="button"
                  onClick={onPullSync}
                  disabled={!isOnline || syncStatus === 'syncing'}
                  className="archive-backup-btn"
                >
                  <Download className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>Pull Cloud → Local</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-stone-200/70">
                <span className="vibes-hint">
                  <RefreshCw className="w-3 h-3 inline mr-1" style={{ color: accentColor }} />
                  Auto-syncs changes when online
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="vibes-clear-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
