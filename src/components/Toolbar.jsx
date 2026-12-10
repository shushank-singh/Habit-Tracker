import React, { useState, useRef, useEffect } from 'react';
import {
  Printer,
  Download,
  Volume2,
  VolumeX,
  Type,
  BarChart2,
  Calendar,
  Sparkles,
  Eraser,
  SlidersHorizontal,
  X,
  LayoutList,
  CircleDot,
  Sun,
  Moon,
  ScrollText,
  Palette,
  SmilePlus,
  Trash2,
  History,
  BookOpen,
  Timer,
  Upload,
} from 'lucide-react';
import { exportToPNG, exportToSVG } from '../utils/export';
import { getCheckStatus } from '../utils/habitStatus';
import {
  COLOR_PALETTES,
  DESK_THEMES,
  FONT_STYLES,
  INK_PALETTES,
  MOOD_OPTIONS,
  STICKER_PACK,
  getDeskTheme,
  getPalette,
} from '../utils/themes';
import {
  SAMPLE_INITIAL_STATE,
  BLANK_INITIAL_STATE,
  buildSampleInitialState,
} from './HabitTrackerSheet';
import {
  getEffectiveDayForSheet,
  getTodayParts,
  formatSheetDayLabel,
} from '../utils/dateTime';

function LiveClockPill({ isCurrentMonthSheet, onJumpToToday, onOpenTasks, accentColor }) {
  const [clockNow, setClockNow] = useState(() => new Date());

  useEffect(() => {
    const sync = () => setClockNow(new Date());
    const id = setInterval(sync, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const info = getTodayParts(clockNow);

  return (
    <button
      type="button"
      onClick={() => (isCurrentMonthSheet ? onOpenTasks?.() : onJumpToToday?.())}
      className={`tb-clock-pill ${!isCurrentMonthSheet ? 'is-off-month' : ''}`}
      style={!isCurrentMonthSheet ? { borderColor: `${accentColor}66`, color: accentColor } : undefined}
      title={
        isCurrentMonthSheet
          ? `${info.fullDateLabel} · ${info.timeWithSeconds} (Click for My Day Tasks)`
          : `${info.fullDateLabel} · ${info.timeWithSeconds} (Click to jump to ${info.monthName} ${info.year})`
      }
    >
      <span className="tb-clock-dot" style={{ backgroundColor: accentColor }} aria-hidden="true" />
      <span className="tb-clock-date">{info.shortDateLabel}</span>
      <span aria-hidden="true">·</span>
      <span className="tb-clock-time">{info.timeShort}</span>
    </button>
  );
}

const MONTHS = [
  { name: 'January', days: 31 },
  { name: 'February', days: 28 },
  { name: 'March', days: 31 },
  { name: 'April', days: 30 },
  { name: 'May', days: 31 },
  { name: 'June', days: 30 },
  { name: 'July', days: 31 },
  { name: 'August', days: 31 },
  { name: 'September', days: 30 },
  { name: 'October', days: 31 },
  { name: 'November', days: 30 },
  { name: 'December', days: 31 },
];

export default function Toolbar({
  state,
  setState,
  inkColor,
  setInkColor,
  fontStyle,
  setFontStyle,
  soundEnabled,
  setSoundEnabled,
  deskTheme,
  setDeskTheme,
  colorPalette,
  setColorPalette,
  archiveCount = 1,
  onOpenArchive,
  onSwitchMonth,
  onJumpToToday,
  todayDate = new Date(),
  isCurrentMonthSheet = true,
  onOpenJournal,
  journalCount = 0,
  isFocusOpen = false,
  onToggleFocus,
  timerStatus,
  onExportBackup,
  onRestoreBackup,
  onOpenStory,
  onOpenTasks,
  pendingTasksCount = 0,
  onOpenReminders,
  remindersEnabled = false,
  onOpenSync,
  onOpenCoach,
  onOpenSettings,
  activeView = 'dashboard',
  onChangeView,
  cloudUser = null,
  syncStatus = 'idle',
  isOnline = true,
  canInstall = false,
  onInstallApp,
  onOpenStats,
  onNotify,
  svgRef,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
}) {
  const [isVibesOpen, setIsVibesOpen] = useState(false);
  const [vibeDay, setVibeDay] = useState(() => getEffectiveDayForSheet(state, todayDate));
  const vibesWrapRef = useRef(null);
  const backupFileRef = useRef(null);

  const activePalette = getPalette(colorPalette);
  const activeDesk = getDeskTheme(deskTheme);
  const todayInfo = getTodayParts(todayDate);
  const todayDayNum = isCurrentMonthSheet
    ? Math.min(Math.max(1, todayDate.getDate()), state.monthType || 31)
    : null;

  useEffect(() => {
    setVibeDay(getEffectiveDayForSheet(state, todayDate));
  }, [state.month, state.year, state.monthType, todayDayNum]);

  useEffect(() => {
    if (!isVibesOpen) return;
    const handleOutside = (e) => {
      if (e.target.closest?.('[data-vibes-trigger="true"]')) return;
      if (vibesWrapRef.current && !vibesWrapRef.current.contains(e.target)) {
        setIsVibesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isVibesOpen]);

  useEffect(() => {
    const maxDays = state.monthType || 31;
    if (vibeDay > maxDays) setVibeDay(maxDays);
  }, [state.monthType, vibeDay]);
  const matchedMonth = MONTHS.find(
    (m) => m.name.toLowerCase() === (state.month || '').trim().toLowerCase()
  );
  const isFebruary = matchedMonth?.name === 'February';

  // Quick monthly completion badge
  const totalDays = state.monthType || 31;
  const activeHabits = (state.dailyHabits || []).filter((h) => h.name?.trim());
  const totalPossible = activeHabits.length * totalDays;
  let totalDone = 0;
  if (totalPossible > 0) {
    (state.dailyHabits || []).forEach((h, idx) => {
      if (!h.name?.trim()) return;
      for (let d = 1; d <= totalDays; d++) {
        if (getCheckStatus(state.checks?.[`${idx}-${d}`]) === 'done') totalDone++;
      }
    });
  }
  const completionPct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;

  const handleMonthChange = (e) => {
    const selected = MONTHS.find((m) => m.name === e.target.value);
    if (selected) {
      if (onSwitchMonth) {
        onSwitchMonth({
          monthName: selected.name,
          year: state.year || new Date().getFullYear(),
          carryOver: true,
        });
      } else {
        setState({
          ...state,
          month: selected.name,
          monthType: selected.days,
        });
      }
    }
  };

  const handleLeapToggle = () => {
    setState({
      ...state,
      month: 'February',
      monthType: state.monthType === 29 ? 28 : 29,
    });
  };

  const handlePrint = () => {
    setIsMobileMenuOpen?.(false);
    window.print();
  };

  const fileSlug = (state.month || 'habit-tracker').trim().toLowerCase().replace(/\s+/g, '-');

  const handleExportPNG = () => {
    if (svgRef.current) {
      exportToPNG(svgRef.current, `${fileSlug}-a4-habit-tracker.png`, activeDesk.paperBg);
      setIsMobileMenuOpen?.(false);
      onNotify?.({ text: 'Exported A4 PNG (3508 × 2480)' });
    }
  };

  const handleExportSVG = () => {
    if (svgRef.current) {
      exportToSVG(svgRef.current, `${fileSlug}-a4-habit-tracker.svg`);
      setIsMobileMenuOpen?.(false);
      onNotify?.({ text: 'Exported A4 Vector SVG (297 × 210 mm)' });
    }
  };

  const loadSample = () => {
    const prevState = state;
    const sampleForNow = buildSampleInitialState(new Date());
    setState(sampleForNow);
    setIsMobileMenuOpen?.(false);
    onNotify?.({
      text: `Sample habits loaded for ${sampleForNow.month} ${sampleForNow.year}`,
      undo: () => setState(prevState),
    });
  };

  const clearSheet = () => {
    const prevState = state;
    setState({
      ...BLANK_INITIAL_STATE,
      month: state.month,
      year: state.year || BLANK_INITIAL_STATE.year,
      monthType: state.monthType,
      createdAt: Date.now(),
      autoCrossedThroughKey: undefined,
    });
    setIsMobileMenuOpen?.(false);
    onNotify?.({
      text: 'Sheet cleared',
      undo: () => setState(prevState),
    });
  };

  const handleSetDayMood = (day, moodId) => {
    const currentMood = state.moods?.[day];
    const nextMoods = { ...(state.moods || {}) };
    if (currentMood === moodId) {
      delete nextMoods[day];
    } else {
      nextMoods[day] = moodId;
    }
    setState({ ...state, moods: nextMoods });
  };

  const handleAddSticker = (emoji) => {
    const existing = state.stickers || [];
    // Smart aesthetic anchor spots around open margins / corners / center ring
    const spots = [
      { x: 95, y: 785, rot: -10 },
      { x: 732, y: 792, rot: 8 },
      { x: 1188, y: 158, rot: 12 },
      { x: 1185, y: 845, rot: -8 },
      { x: 780, y: 145, rot: 6 },
      { x: 642, y: 805, rot: -12 },
      { x: 185, y: 810, rot: 10 },
      { x: 830, y: 615, rot: -6 },
    ];
    const spot = spots[existing.length % spots.length];
    const jitterX = ((existing.length * 17) % 24) - 12;
    const jitterY = ((existing.length * 13) % 20) - 10;
    const newSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      x: spot.x + jitterX,
      y: spot.y + jitterY,
      scale: 1,
      rotation: spot.rot,
    };
    setState({ ...state, stickers: [...existing, newSticker] });
    onNotify?.({ text: `Added ${emoji} sticker · Drag it anywhere on the sheet!` });
  };

  const handleClearStickers = () => {
    const prevStickers = state.stickers || [];
    if (prevStickers.length === 0) return;
    setState({ ...state, stickers: [] });
    onNotify?.({
      text: 'Cleared all stickers',
      undo: () => setState((curr) => ({ ...curr, stickers: prevStickers })),
    });
  };

  const renderControlsCluster = () => (
    <>
      <div className="tb-seg-group">
        <button
          onClick={loadSample}
          className="tb-seg-btn"
          title="Load sample habits and checkmarks"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: '#b48a14' }} />
          <span>Sample</span>
        </button>
        <div className="tb-seg-divider" />
        <button
          onClick={clearSheet}
          className="tb-seg-btn"
          title="Clear all habits, checkmarks, and notes"
        >
          <Eraser className="w-3.5 h-3.5 text-stone-500 shrink-0" />
          <span>Clear</span>
        </button>
      </div>

      <div className="tb-pill">
        <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: '#1D9589' }} />
        <select
          value={matchedMonth ? matchedMonth.name : ''}
          onChange={handleMonthChange}
          aria-label="Select Month"
          className="tb-select"
        >
          {!matchedMonth && (
            <option value="">
              {state.month || 'Custom'} ({state.monthType}d)
            </option>
          )}
          {MONTHS.map((m) => (
            <option key={m.name} value={m.name}>
              {m.name} ({m.name === 'February' ? (state.monthType === 29 ? '29d' : '28d') : `${m.days}d`})
            </option>
          ))}
        </select>
        {isFebruary && (
          <button
            onClick={handleLeapToggle}
            className={`tb-leap-btn ${state.monthType === 29 ? 'is-active' : ''}`}
            title="Toggle Leap Year February (28 vs 29 days)"
          >
            {state.monthType === 29 ? '29d' : '28d'}
          </button>
        )}
      </div>

      <div className="tb-pill tb-ink-group" title="Text / Pen Ink Color">
        {INK_PALETTES.map((p) => (
          <button
            key={p.name}
            onClick={() => setInkColor(p.color)}
            title={p.name}
            aria-label={p.name}
            className={`tb-ink-dot ${inkColor?.toLowerCase() === p.color.toLowerCase() ? 'is-selected' : ''}`}
            style={{ backgroundColor: p.color }}
          />
        ))}
        <label
          className={`tb-ink-custom ${
            !INK_PALETTES.some((p) => p.color.toLowerCase() === inkColor?.toLowerCase())
              ? 'is-selected'
              : ''
          }`}
          title="Pick any custom text color"
          aria-label="Custom text color"
          style={
            !INK_PALETTES.some((p) => p.color.toLowerCase() === inkColor?.toLowerCase())
              ? { background: inkColor }
              : undefined
          }
        >
          <input
            type="color"
            value={inkColor || '#1d3557'}
            onChange={(e) => setInkColor(e.target.value)}
            className="hidden-color-input"
          />
        </label>
      </div>

      <div className="tb-pill" title="Text Font Style">
        <Type className="w-3.5 h-3.5 text-stone-500 shrink-0" />
        <select
          value={FONT_STYLES[fontStyle] ? fontStyle : 'handwriting'}
          onChange={(e) => setFontStyle(e.target.value)}
          aria-label="Select Text Font"
          className="tb-select"
        >
          {Object.values(FONT_STYLES).map((f) => (
            <option key={f.id} value={f.id}>
              {f.emoji} {f.label}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={() => setSoundEnabled(!soundEnabled)}
        className={`tb-icon-btn ${soundEnabled ? 'is-sound-on' : ''}`}
        title={soundEnabled ? 'Mute Pen Tick Sound' : 'Enable Pen Tick Sound'}
        aria-label={soundEnabled ? 'Mute Pen Tick Sound' : 'Enable Pen Tick Sound'}
      >
        {soundEnabled ? (
          <Volume2 className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-stone-400" />
        )}
      </button>

      {/* Desk Theme Switcher (Light / Sepia / Dark) */}
      <div className="tb-seg-group tb-theme-seg" title="Desk & Paper Theme">
        <button
          onClick={() => setDeskTheme('light')}
          className={`tb-seg-btn tb-theme-btn ${deskTheme === 'light' ? 'is-active' : ''}`}
          title="Studio Paper (Light)"
          aria-label="Studio Paper Theme"
        >
          <span>☀️</span>
          <span>Light</span>
        </button>
        <div className="tb-seg-divider" />
        <button
          onClick={() => setDeskTheme('sepia')}
          className={`tb-seg-btn tb-theme-btn ${deskTheme === 'sepia' ? 'is-active' : ''}`}
          title="Vintage Kraft (Warm Sepia)"
          aria-label="Vintage Kraft Theme"
        >
          <span>📜</span>
          <span>Kraft</span>
        </button>
        <div className="tb-seg-divider" />
        <button
          onClick={() => setDeskTheme('dark')}
          className={`tb-seg-btn tb-theme-btn ${deskTheme === 'dark' ? 'is-active' : ''}`}
          title="Night Desk (Dark Mode)"
          aria-label="Night Desk Theme"
        >
          <span>🌙</span>
          <span>Dark</span>
        </button>
      </div>

      {/* Custom Color Palette Selector */}
      <div className="tb-pill tb-palette-pill" title="Color Palette">
        <Palette className="w-3.5 h-3.5 shrink-0" style={{ color: activePalette.themeColors.tealBanner }} />
        <select
          value={colorPalette}
          onChange={(e) => setColorPalette(e.target.value)}
          aria-label="Select Color Palette"
          className="tb-select"
        >
          {Object.values(COLOR_PALETTES).map((pal) => (
            <option key={pal.id} value={pal.id}>
              {pal.emoji} {pal.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );

  return (
    <>
      <header className="no-print tb-header">
        <div
          className="tb-accent-bar"
          style={{
            background: `linear-gradient(90deg, ${activePalette.themeColors.goldBanner} 0%, ${activePalette.themeColors.goldBanner} 52%, ${activePalette.themeColors.tealBanner} 52%, ${activePalette.themeColors.tealBanner} 100%)`,
          }}
        />
        <div className="tb-main-row">
          {/* Brand */}
          <div className="tb-brand">
            <svg width="21" height="21" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
              <path d="M12 2 A10 10 0 1 1 2 12" fill="none" stroke={activePalette.themeColors.tealBanner} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M12 5.5 A6.5 6.5 0 1 1 5.5 12" fill="none" stroke={activePalette.themeColors.goldBanner} strokeWidth="3" strokeLinecap="round" />
              <rect x="4" y="4" width="6" height="2.6" rx="1" fill={activePalette.numberBoxColors[0]} />
              <rect x="4" y="7.6" width="6" height="2.6" rx="1" fill={activePalette.numberBoxColors[4]} />
            </svg>
            <span className="font-serif italic font-bold tb-brand-title">
              Habit Tracker
            </span>
            <span className="tb-badge-a4">
              A4 · {completionPct}%
            </span>
            <LiveClockPill
              isCurrentMonthSheet={isCurrentMonthSheet}
              onJumpToToday={onJumpToToday}
              onOpenTasks={onOpenTasks}
              accentColor={activePalette.themeColors.tealBanner}
            />
            {!isCurrentMonthSheet && onJumpToToday && (
              <button
                type="button"
                onClick={onJumpToToday}
                className="tb-today-jump-btn"
                style={{
                  color: activePalette.themeColors.tealBanner,
                  borderColor: `${activePalette.themeColors.tealBanner}55`,
                  backgroundColor: `${activePalette.themeColors.tealBanner}12`,
                }}
                title={`Return to ${todayInfo.monthName} ${todayInfo.year}`}
              >
                Today
              </button>
            )}
            {onChangeView && (
              <div className="tb-seg-group tb-view-pill-group" role="tablist" aria-label="Workspace Route">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === 'dashboard'}
                  onClick={() => onChangeView('dashboard')}
                  className={`tb-seg-btn ${activeView === 'dashboard' ? 'is-view-active' : ''}`}
                >
                  <span>✨ Overview</span>
                </button>
                <div className="tb-seg-divider" />
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === 'tracker'}
                  onClick={() => onChangeView('tracker')}
                  className={`tb-seg-btn ${activeView === 'tracker' ? 'is-view-active' : ''}`}
                >
                  <span>📄 Tracker</span>
                </button>
                <div className="tb-seg-divider" />
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === 'ai-coach'}
                  onClick={() => onChangeView('ai-coach')}
                  className={`tb-seg-btn ${activeView === 'ai-coach' ? 'is-view-active' : ''}`}
                >
                  <span>🤖 AI Coach</span>
                </button>
              </div>
            )}
          </div>

          {/* Desktop center controls (>= 1024px) */}
          <div className="tb-desktop-controls">
            {renderControlsCluster()}
          </div>

          {/* Right Actions */}
          <div className="tb-actions">
            <div className="tb-studio-tools">
              {/* Vibes: Mood & Stickers */}
              <button
                data-vibes-trigger="true"
                onClick={() => setIsVibesOpen((o) => !o)}
                className={`tb-btn ${isVibesOpen ? 'is-active-pill' : ''}`}
                title="Daily Mood Tracker & Journal Stickers"
              >
                <span aria-hidden="true">🎨</span>
                <span>Stickers</span>
              </button>

              <button
                onClick={onOpenJournal}
                className="tb-btn"
                title="Daily Journal & Reflection Notes"
              >
                <span aria-hidden="true">📝</span>
                <span>Journal</span>
                {journalCount > 0 && (
                  <span className="tb-arch-count">{journalCount}</span>
                )}
              </button>

              <button
                onClick={onToggleFocus}
                className={`tb-btn ${isFocusOpen || timerStatus?.isRunning ? 'is-active-pill' : ''}`}
                title="Built-in Pomodoro Focus Timer"
              >
                <span aria-hidden="true">🍅</span>
                {timerStatus?.isRunning ? (
                  <span className="tb-timer-live">{timerStatus.formatted}</span>
                ) : (
                  <span>Focus</span>
                )}
              </button>

              <button
                onClick={onOpenArchive}
                className="tb-btn"
                title="Multi-Month Archive & History"
              >
                <span aria-hidden="true">🗓️</span>
                <span>Archive</span>
                {archiveCount > 1 && (
                  <span className="tb-arch-count">{archiveCount}</span>
                )}
              </button>

              <button onClick={onOpenStory} className="tb-btn" title="Generate 9:16 Monthly Recap Story Card">
                <span aria-hidden="true">📸</span>
                <span>Story</span>
              </button>

              <button
                onClick={onOpenTasks}
                className="tb-btn"
                title="My Day Tasks & Habit Sub-Tasks (Offline)"
              >
                <span aria-hidden="true">✅</span>
                <span>Tasks</span>
                {pendingTasksCount > 0 && (
                  <span className="tb-arch-count">{pendingTasksCount}</span>
                )}
              </button>

              <button
                onClick={onOpenReminders}
                className={`tb-btn ${remindersEnabled ? 'is-active-pill' : ''}`}
                title={isOnline ? 'Install App (PWA) & Daily Reminders' : 'Offline Mode · App & Reminders'}
              >
                <span aria-hidden="true">{isOnline ? '🔔' : '⚡'}</span>
                <span>{canInstall ? 'App' : 'Remind'}</span>
                {remindersEnabled && <span className="tb-remind-dot" />}
              </button>

              <button
                onClick={onOpenSync}
                className={`tb-btn ${cloudUser ? 'is-active-pill' : ''}`}
                title={
                  cloudUser
                    ? `Cloud Sync (${cloudUser.email}) · ${syncStatus}`
                    : 'Sign in to Sync across Laptop & Mobile'
                }
              >
                <span aria-hidden="true">☁️</span>
                <span>Sync</span>
                {cloudUser && <span className="tb-remind-dot" />}
              </button>

              {canInstall && (
                <button
                  onClick={onInstallApp}
                  className="tb-btn tb-install-btn"
                  title="Install Habit Tracker as Desktop/Mobile App"
                >
                  <span aria-hidden="true">📲</span>
                  <span>Install</span>
                </button>
              )}

              <button onClick={onOpenStats} className="tb-btn tb-stats-btn" title="View Stats & Streaks">
                <span aria-hidden="true">📊</span>
                <span>Stats</span>
              </button>

              {onOpenSettings && (
                <button
                  onClick={onOpenSettings}
                  className="tb-btn"
                  title="Studio Settings & Shortcuts (Ctrl/⌘+K)"
                  aria-label="Open Studio Settings"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                </button>
              )}
            </div>

            <div className="tb-seg-group tb-desktop-export">
              <button
                onClick={handleExportPNG}
                className="tb-seg-btn"
                title="Download A4 Landscape 300 DPI PNG (3508 × 2480)"
              >
                <Download className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                <span>PNG</span>
              </button>
              <div className="tb-seg-divider" />
              <button
                onClick={handleExportSVG}
                className="tb-seg-btn"
                title="Download A4 Landscape Vector SVG (297mm × 210mm)"
              >
                <span>SVG</span>
              </button>
              <div className="tb-seg-divider" />
              <button
                onClick={() => {
                  onExportBackup?.();
                  setIsMobileMenuOpen?.(false);
                }}
                className="tb-seg-btn"
                title="Download Full JSON Backup (All months & preferences)"
              >
                <span>JSON</span>
              </button>
              <div className="tb-seg-divider" />
              <button
                onClick={() => backupFileRef.current?.click()}
                className="tb-seg-btn"
                title="Restore from .json Backup File"
                aria-label="Restore JSON Backup"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" style={{ color: activePalette.themeColors.tealBanner }} />
                <span>Restore</span>
              </button>
            </div>

            {/* Mobile-only Customize / Export Sheet button (< 768px) */}
            <button
              onClick={() => setIsMobileMenuOpen?.(true)}
              className="tb-btn tb-mobile-menu-btn"
              title="Customize & Export"
              aria-label="Customize & Export"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: '#1D9589' }} />
              <span>Menu</span>
            </button>

            <button
              onClick={handlePrint}
              className="tb-print-btn"
              title="Print or Save as PDF (A4 Landscape)"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span className="tb-print-label-full">Print / PDF</span>
              <span className="tb-print-label-short">PDF</span>
            </button>
          </div>
        </div>

        {/* Tablet & Compact Desktop controls strip (768px..1559px) */}
        <div className="tb-tablet-strip">
          {renderControlsCluster()}
          <div className="tb-seg-group tb-tablet-export">
            <button onClick={handleExportPNG} className="tb-seg-btn">
              <Download className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span>PNG</span>
            </button>
            <div className="tb-seg-divider" />
            <button onClick={handleExportSVG} className="tb-seg-btn">
              <span>SVG</span>
            </button>
            <div className="tb-seg-divider" />
            <button onClick={() => onExportBackup?.()} className="tb-seg-btn" title="Export JSON Backup">
              <span>JSON</span>
            </button>
            <div className="tb-seg-divider" />
            <button onClick={() => backupFileRef.current?.click()} className="tb-seg-btn" title="Restore JSON Backup">
              <Upload className="w-3.5 h-3.5 shrink-0" style={{ color: activePalette.themeColors.tealBanner }} />
              <span>Restore</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Studio Tools Strip (< 1024px) */}
        <div className="tb-mobile-tools-strip">
          <button
            data-vibes-trigger="true"
            onClick={() => {
              setIsMobileMenuOpen?.(false);
              setIsVibesOpen((o) => !o);
            }}
            className={`tb-btn ${isVibesOpen ? 'is-active-pill' : ''}`}
          >
            <span aria-hidden="true">🎨</span>
            <span>Stickers</span>
          </button>
          <button onClick={onOpenJournal} className="tb-btn">
            <span aria-hidden="true">📝</span>
            <span>Journal</span>
            {journalCount > 0 && <span className="tb-arch-count">{journalCount}</span>}
          </button>
          <button
            onClick={onToggleFocus}
            className={`tb-btn ${isFocusOpen || timerStatus?.isRunning ? 'is-active-pill' : ''}`}
          >
            <span aria-hidden="true">🍅</span>
            <span>{timerStatus?.isRunning ? timerStatus.formatted : 'Focus'}</span>
          </button>
          <button onClick={onOpenArchive} className="tb-btn">
            <span aria-hidden="true">🗓️</span>
            <span>Archive</span>
            {archiveCount > 1 && <span className="tb-arch-count">{archiveCount}</span>}
          </button>
          <button onClick={onOpenStory} className="tb-btn">
            <span aria-hidden="true">📸</span>
            <span>Story</span>
          </button>
          <button onClick={onOpenTasks} className="tb-btn azur-tb-btn">
            <span aria-hidden="true">✅</span>
            <span>Tasks</span>
            {pendingTasksCount > 0 && <span className="tb-arch-count">{pendingTasksCount}</span>}
          </button>
          <button
            onClick={onOpenReminders}
            className={`tb-btn ${remindersEnabled ? 'is-active-pill' : ''}`}
          >
            <span aria-hidden="true">{isOnline ? '🔔' : '⚡'}</span>
            <span>Remind</span>
          </button>
          <button
            onClick={onOpenSync}
            className={`tb-btn ${cloudUser ? 'is-active-pill' : ''}`}
          >
            <span aria-hidden="true">☁️</span>
            <span>Sync</span>
          </button>
          {onChangeView && (
            <button
              onClick={() => onChangeView(activeView === 'tracker' ? 'dashboard' : 'tracker')}
              className={`tb-btn ${activeView === 'tracker' ? 'is-active-pill' : ''}`}
            >
              <span aria-hidden="true">{activeView === 'tracker' ? '✨' : '📄'}</span>
              <span>{activeView === 'tracker' ? 'Overview' : 'Tracker'}</span>
            </button>
          )}
          {canInstall && (
            <button onClick={onInstallApp} className="tb-btn tb-install-btn">
              <span aria-hidden="true">📲</span>
              <span>Install</span>
            </button>
          )}
          <button onClick={onOpenStats} className="tb-btn">
            <span aria-hidden="true">📊</span>
            <span>Stats</span>
          </button>
          <span className="tb-mobile-pct">
            {todayInfo.shortDateLabel} · {completionPct}%
          </span>
        </div>

        {/* Shared Vibes Popover (Works on Desktop, Tablet & Mobile) */}
        {isVibesOpen && (
          <div ref={vibesWrapRef} className="vibes-popover" onClick={(e) => e.stopPropagation()}>
            <div className="vibes-pop-head">
              <span className="font-serif italic vibes-pop-title">Journal Vibes</span>
              <button
                onClick={() => setIsVibesOpen(false)}
                className="stats-close-btn"
                aria-label="Close Vibes"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Daily Mood Quick Logger */}
            <div className="vibes-section">
              <div className="vibes-section-head">
                <span className="vibes-label">Daily Mood</span>
                <select
                  value={vibeDay}
                  onChange={(e) => setVibeDay(Number(e.target.value))}
                  className="vibes-day-select"
                  aria-label="Select day for mood"
                >
                  {Array.from({ length: totalDays }, (_, i) => {
                    const d = i + 1;
                    const dayStr = formatSheetDayLabel(state, d, { weekday: 'short', month: 'short', day: 'numeric' }, todayDate);
                    return (
                      <option key={`vday-${d}`} value={d}>
                        Day {d}{todayDayNum === d ? ' (Today)' : ''} · {dayStr}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="vibes-mood-grid">
                {MOOD_OPTIONS.map((m) => {
                  const isPicked = state.moods?.[vibeDay] === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleSetDayMood(vibeDay, m.id)}
                      className={`vibes-mood-btn ${isPicked ? 'is-picked' : ''}`}
                      style={isPicked ? { borderColor: m.color, backgroundColor: `${m.color}20` } : undefined}
                      title={m.label}
                    >
                      <span className="text-base leading-none">{m.emoji}</span>
                      <span className="vibes-mood-name">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aesthetic Stickers Tray */}
            <div className="vibes-section">
              <div className="vibes-section-head">
                <span className="vibes-label">Drop Stickers on Sheet</span>
                {(state.stickers?.length || 0) > 0 && (
                  <button
                    onClick={handleClearStickers}
                    className="vibes-clear-btn"
                    title="Remove all stickers"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear ({state.stickers.length})</span>
                  </button>
                )}
              </div>
              <div className="vibes-sticker-grid">
                {STICKER_PACK.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleAddSticker(emoji)}
                    className="vibes-sticker-btn"
                    title={`Add ${emoji} sticker to sheet`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <p className="vibes-hint">
                Tip: Drag any sticker on the A4 sheet to move it, or double-click to remove!
              </p>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Customize & Export Bottom Sheet (< 768px) */}
      {isMobileMenuOpen && (
        <div
          className="no-print mob-sheet-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="mob-sheet-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mob-sheet-handle" />
            <div className="mob-sheet-header">
              <span className="font-serif italic mob-sheet-title">Customize & Export</span>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="stats-close-btn"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mob-sheet-body">
              {/* Month */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Month</span>
                <div className="flex items-center gap-2">
                  <select
                    value={matchedMonth ? matchedMonth.name : ''}
                    onChange={handleMonthChange}
                    className="mob-sheet-select"
                  >
                    {!matchedMonth && (
                      <option value="">
                        {state.month || 'Custom'} ({state.monthType}d)
                      </option>
                    )}
                    {MONTHS.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name} ({m.name === 'February' ? (state.monthType === 29 ? '29d' : '28d') : `${m.days}d`})
                      </option>
                    ))}
                  </select>
                  {isFebruary && (
                    <button
                      onClick={handleLeapToggle}
                      className={`tb-leap-btn ${state.monthType === 29 ? 'is-active' : ''}`}
                    >
                      {state.monthType === 29 ? 'Leap 29d' : '28d'}
                    </button>
                  )}
                </div>
              </div>

              {/* Pen Ink Color */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Text Color</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {INK_PALETTES.map((p) => (
                    <button
                      key={p.name}
                      onClick={() => setInkColor(p.color)}
                      aria-label={p.name}
                      title={p.name}
                      className={`mob-ink-swatch ${
                        inkColor?.toLowerCase() === p.color.toLowerCase() ? 'is-selected' : ''
                      }`}
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                  <label
                    className={`tb-ink-custom mob-ink-custom ${
                      !INK_PALETTES.some((p) => p.color.toLowerCase() === inkColor?.toLowerCase())
                        ? 'is-selected'
                        : ''
                    }`}
                    title="Pick any custom text color"
                    style={
                      !INK_PALETTES.some((p) => p.color.toLowerCase() === inkColor?.toLowerCase())
                        ? { background: inkColor }
                        : undefined
                    }
                  >
                    <input
                      type="color"
                      value={inkColor || '#1d3557'}
                      onChange={(e) => setInkColor(e.target.value)}
                      className="hidden-color-input"
                    />
                  </label>
                </div>
              </div>

              {/* Desk Theme */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Desk Theme</span>
                <div className="flex items-center gap-1.5">
                  {Object.values(DESK_THEMES).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDeskTheme(t.id)}
                      className={`mob-theme-chip ${deskTheme === t.id ? 'is-selected' : ''}`}
                    >
                      <span>{t.emoji}</span>
                      <span>{t.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Palette */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Color Palette</span>
                <select
                  value={colorPalette}
                  onChange={(e) => setColorPalette(e.target.value)}
                  className="mob-sheet-select"
                  aria-label="Color Palette"
                >
                  {Object.values(COLOR_PALETTES).map((pal) => (
                    <option key={pal.id} value={pal.id}>
                      {pal.emoji} {pal.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Typography & Sound */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Font & Sound</span>
                <div className="flex items-center gap-2">
                  <select
                    value={FONT_STYLES[fontStyle] ? fontStyle : 'handwriting'}
                    onChange={(e) => setFontStyle(e.target.value)}
                    aria-label="Select Text Font"
                    className="mob-sheet-select"
                  >
                    {Object.values(FONT_STYLES).map((f) => (
                      <option key={`mob-f-${f.id}`} value={f.id}>
                        {f.emoji} {f.label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`tb-icon-btn ${soundEnabled ? 'is-sound-on' : ''}`}
                    aria-label="Toggle sound"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4" style={{ color: '#1D9589' }} />
                    ) : (
                      <VolumeX className="w-4 h-4 text-stone-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* Archive, Journal & Focus */}
              <div className="mob-sheet-row">
                <span className="mob-sheet-label">Studio Tools</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen?.(false);
                      onOpenArchive?.();
                    }}
                    className="tb-btn"
                  >
                    <History className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                    <span>History ({archiveCount})</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen?.(false);
                      onOpenJournal?.();
                    }}
                    className="tb-btn"
                  >
                    <BookOpen className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                    <span>Journal</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen?.(false);
                      onToggleFocus?.();
                    }}
                    className="tb-btn"
                  >
                    <Timer className="w-3.5 h-3.5" style={{ color: activePalette.themeColors.tealBanner }} />
                    <span>{timerStatus?.isRunning ? timerStatus.formatted : 'Focus'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen?.(false);
                      onOpenTasks?.();
                    }}
                    className="tb-btn"
                  >
                    <span aria-hidden="true">✅</span>
                    <span>Tasks</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen?.(false);
                      onOpenReminders?.();
                    }}
                    className="tb-btn"
                  >
                    <span aria-hidden="true">📲</span>
                    <span>App / Remind</span>
                  </button>
                </div>
              </div>

              {/* Presets */}
              <div className="mob-sheet-actions-grid">
                <button onClick={loadSample} className="mob-sheet-action-btn">
                  <Sparkles className="w-4 h-4" style={{ color: '#b48a14' }} />
                  <span>Load Sample</span>
                </button>
                <button onClick={clearSheet} className="mob-sheet-action-btn">
                  <Eraser className="w-4 h-4 text-stone-500" />
                  <span>Clear Sheet</span>
                </button>
              </div>

              {/* A4 Exports */}
              <div className="mob-sheet-export-grid">
                <button onClick={handleExportPNG} className="mob-sheet-action-btn">
                  <Download className="w-4 h-4 text-stone-600" />
                  <span>A4 PNG</span>
                </button>
                <button onClick={handleExportSVG} className="mob-sheet-action-btn">
                  <Download className="w-4 h-4 text-stone-600" />
                  <span>A4 SVG</span>
                </button>
                <button onClick={handlePrint} className="mob-sheet-print-btn">
                  <Printer className="w-4 h-4" />
                  <span>A4 PDF</span>
                </button>
              </div>

              {/* JSON Backup & Restore */}
              <div className="mob-sheet-actions-grid">
                <button
                  onClick={() => {
                    onExportBackup?.();
                    setIsMobileMenuOpen?.(false);
                  }}
                  className="mob-sheet-action-btn"
                >
                  <Download className="w-4 h-4" style={{ color: activePalette.themeColors.tealBanner }} />
                  <span>Backup (.json)</span>
                </button>
                <button
                  onClick={() => backupFileRef.current?.click()}
                  className="mob-sheet-action-btn"
                >
                  <Upload className="w-4 h-4" style={{ color: activePalette.themeColors.tealBanner }} />
                  <span>Restore (.json)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shared Hidden File Input for JSON Backup Restore (Desktop, Tablet & Mobile) */}
      <input
        ref={backupFileRef}
        type="file"
        accept="application/json,.json"
        className="hidden-file-input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const ok = onRestoreBackup?.(String(reader.result || ''), 'replace');
            if (ok) setIsMobileMenuOpen?.(false);
          };
          reader.readAsText(file);
          e.target.value = '';
        }}
      />
    </>
  );
}
