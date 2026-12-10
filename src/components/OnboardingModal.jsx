import React, { useState } from 'react';
import { X, ArrowRight, Check, Sparkles } from 'lucide-react';
import { COLOR_PALETTES, DESK_THEMES, getPalette } from '../utils/themes';

export const ONBOARDED_KEY = 'habit_tracker_onboarded_v1';

export default function OnboardingModal({
  isOpen,
  onClose,
  state,
  setState,
  prefs,
  setPrefs,
  reminders,
  setReminders,
  onNotify,
}) {
  const [step, setStep] = useState(1);
  const [starterHabits, setStarterHabits] = useState(() => [
    state?.dailyHabits?.[0]?.name || 'Deep Study / Work (60m)',
    state?.dailyHabits?.[1]?.name || 'Drink 2L Water',
    state?.dailyHabits?.[2]?.name || 'Exercise / Walk',
    state?.dailyHabits?.[3]?.name || 'Read 15 Pages',
    state?.dailyHabits?.[4]?.name || 'Sleep Before 11 PM',
  ]);

  if (!isOpen) return null;

  const activePalette = getPalette(prefs?.colorPalette || 'classic');
  const accentColor = activePalette.themeColors.tealBanner;

  const finishOnboarding = () => {
    try {
      localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      // ignore
    }
    const nextDaily = (state?.dailyHabits || []).map((h, i) =>
      i < starterHabits.length ? { ...h, name: starterHabits[i].trim() } : h
    );
    setState({ ...state, dailyHabits: nextDaily });
    onNotify?.({ text: 'Your studio is ready ✨' });
    onClose();
  };

  return (
    <div className="no-print archive-backdrop" onClick={finishOnboarding}>
      <div
        className="archive-modal pwa-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Welcome Onboarding"
      >
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                Welcome to Habit Studio
              </h2>
              <p className="archive-subtitle">Step {step} of 3 · Quick Setup</p>
            </div>
          </div>
          <button
            type="button"
            onClick={finishOnboarding}
            className="stats-close-btn"
            aria-label="Skip Onboarding"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="archive-body">
          {step === 1 && (
            <div className="archive-creator-card">
              <div className="vibes-label mb-2">1. Pick Your Starter Habits</div>
              <div className="flex flex-col gap-2">
                {starterHabits.map((val, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={val}
                    onChange={(e) => {
                      const next = [...starterHabits];
                      next[idx] = e.target.value;
                      setStarterHabits(next);
                    }}
                    placeholder={`Habit ${idx + 1}...`}
                    className="story-tagline-input"
                  />
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="archive-creator-card">
              <div className="vibes-label mb-2">2. Choose Desk Theme &amp; Palette</div>
              <div className="flex gap-2 flex-wrap mb-3">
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
              <div className="flex gap-2 flex-wrap">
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
          )}

          {step === 3 && (
            <div className="archive-creator-card">
              <div className="vibes-label mb-2">3. Daily Reminder Time</div>
              <p className="archive-backup-sub mb-2">
                Set a calm daily check-in time (optional — works offline too).
              </p>
              <input
                type="time"
                value={reminders?.time || '20:30'}
                onChange={(e) =>
                  setReminders((r) => ({ ...r, time: e.target.value }))
                }
                className="story-tagline-input"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="tb-btn"
              >
                Back
              </button>
            ) : (
              <button type="button" onClick={finishOnboarding} className="tb-btn">
                Skip
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="archive-create-btn"
                style={{ backgroundColor: accentColor }}
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishOnboarding}
                className="archive-create-btn"
                style={{ backgroundColor: accentColor }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Start Tracking</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
