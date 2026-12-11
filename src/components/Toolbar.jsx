import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  ChevronDown,
  Sliders,
  Palette,
  Download,
  Printer,
  Upload,
  Sparkles,
  Eraser,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { exportToPNG, exportToSVG } from '../utils/export';
import {
  COLOR_PALETTES,
  DESK_THEMES,
  FONT_STYLES,
  INK_PALETTES,
  STICKER_PACK,
  getDeskTheme,
  getPalette,
} from '../utils/themes';
import {
  SAMPLE_INITIAL_STATE,
  BLANK_INITIAL_STATE,
  buildSampleInitialState,
} from './HabitTrackerSheet';
import { getTodayParts } from '../utils/dateTime';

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

function LiveClockPill({ accentColor }) {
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
    <span className="tb-clock-pill tb-slim-clock" title={`${info.fullDateLabel} · ${info.timeWithSeconds}`}>
      <span className="tb-clock-dot" style={{ backgroundColor: accentColor }} aria-hidden="true" />
      <span className="tb-clock-date">{info.shortDateLabel}</span>
      <span aria-hidden="true">·</span>
      <span className="tb-clock-time">{info.timeShort}</span>
    </span>
  );
}

export default function Toolbar({
  state,
  setState,
  inkColor,
  setInkColor,
  fontStyle,
  setFontStyle,
  deskTheme,
  setDeskTheme,
  colorPalette,
  setColorPalette,
  habitStateMode = 'simple',
  onChangeHabitStateMode,
  enabledFeatures = {},
  onToggleFeature,
  onGoHome,
  onSwitchMonth,
  onOpenTasks,
  onToggleFocus,
  onOpenJournal,
  onOpenStats,
  onOpenCoach,
  onOpenArchive,
  onOpenSync,
  onOpenStory,
  onOpenSettings,
  onExportBackup,
  onRestoreBackup,
  onNotify,
  svgRef,
}) {
  const [openMenu, setOpenMenu] = useState(null); // null | 'features' | 'style' | 'export'
  const toolbarRef = useRef(null);
  const backupFileRef = useRef(null);

  const activePalette = getPalette(colorPalette);
  const activeDesk = getDeskTheme(deskTheme);
  const accentColor = activePalette.themeColors.tealBanner;

  useEffect(() => {
    const handleOutside = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const matchedMonth = MONTHS.find(
    (m) => m.name.toLowerCase() === (state.month || '').trim().toLowerCase()
  );
  const isFebruary = matchedMonth?.name === 'February';
  const fileSlug = (state.month || 'habit-tracker').trim().toLowerCase().replace(/\s+/g, '-');

  const handleMonthChange = (e) => {
    const selected = MONTHS.find((m) => m.name === e.target.value);
    if (!selected) return;
    if (onSwitchMonth) {
      onSwitchMonth({
        monthName: selected.name,
        year: state.year || new Date().getFullYear(),
        carryOver: true,
      });
    } else {
      setState({ ...state, month: selected.name, monthType: selected.days });
    }
  };

  const handleLeapToggle = () => {
    setState({
      ...state,
      month: 'February',
      monthType: state.monthType === 29 ? 28 : 29,
    });
  };

  const loadSample = () => {
    const prevState = state;
    const sampleForNow = buildSampleInitialState(new Date());
    setState(sampleForNow);
    setOpenMenu(null);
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
    setOpenMenu(null);
    onNotify?.({
      text: 'Sheet cleared',
      undo: () => setState(prevState),
    });
  };

  const handleAddSticker = (emoji) => {
    const existing = state.stickers || [];
    const spots = [
      { x: 95, y: 785, rot: -10 },
      { x: 732, y: 792, rot: 8 },
      { x: 1188, y: 158, rot: 12 },
      { x: 1185, y: 845, rot: -8 },
    ];
    const spot = spots[existing.length % spots.length];
    const newSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      x: spot.x,
      y: spot.y,
      scale: 1,
      rotation: spot.rot,
    };
    setState({ ...state, stickers: [...existing, newSticker] });
    onNotify?.({ text: `Added ${emoji} sticker` });
  };

  const featureItems = [
    { key: 'subtasks', label: 'Sub-tasks', onOpen: onOpenTasks },
    { key: 'focus', label: 'Focus Timer', onOpen: onToggleFocus },
    { key: 'journal', label: 'Journal & Moods', onOpen: onOpenJournal },
    { key: 'stickers', label: 'Stickers', onOpen: null },
    { key: 'stats', label: 'Stats', onOpen: onOpenStats },
    { key: 'aiCoach', label: 'AI Coach', onOpen: onOpenCoach },
    { key: 'archive', label: 'Archive', onOpen: onOpenArchive },
    { key: 'cloudSync', label: 'Cloud Sync', onOpen: onOpenSync },
  ];

  const enabledCount = featureItems.filter((f) => Boolean(enabledFeatures[f.key])).length;

  return (
    <header ref={toolbarRef} className="no-print tb-header tb-slim-header">
      <div
        className="tb-accent-bar"
        style={{
          background: `linear-gradient(90deg, ${activePalette.themeColors.goldBanner} 0%, ${activePalette.themeColors.goldBanner} 52%, ${accentColor} 52%, ${accentColor} 100%)`,
        }}
      />

      <div className="tb-slim-row">
        {/* Left: Home link/logo + isolated live clock */}
        <div className="tb-slim-left">
          <button
            type="button"
            onClick={onGoHome}
            className="tb-home-link"
            title="Back to Home Guide (/)"
          >
            <Home className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span className="font-serif italic font-bold">Home</span>
          </button>
          <LiveClockPill accentColor={accentColor} />
        </div>

        {/* Right: Exactly 4 Controls */}
        <div className="tb-slim-controls">
          {/* 1) Habit States: Simple | Advanced */}
          <div className="tb-seg-group" role="group" aria-label="Habit States Mode">
            <button
              type="button"
              onClick={() => onChangeHabitStateMode?.('simple')}
              className={`tb-seg-btn ${habitStateMode === 'simple' ? 'is-view-active' : ''}`}
              title="Simple: click cycles empty → ✓ → empty"
            >
              <span>Simple</span>
            </button>
            <div className="tb-seg-divider" />
            <button
              type="button"
              onClick={() => onChangeHabitStateMode?.('advanced')}
              className={`tb-seg-btn ${habitStateMode === 'advanced' ? 'is-view-active' : ''}`}
              title="Advanced: empty → ✓ → ✕ → ❄️"
            >
              <span>Advanced</span>
            </button>
          </div>

          {/* 2) Features Dropdown */}
          <div className="tb-drop-wrap">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'features' ? null : 'features'))}
              className={`tb-btn ${openMenu === 'features' ? 'is-active-pill' : ''}`}
              aria-expanded={openMenu === 'features'}
            >
              <Sliders className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>Features</span>
              <span className="tb-arch-count">{enabledCount}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {openMenu === 'features' && (
              <div className="tb-dropdown-panel" role="menu">
                <div className="tb-drop-title">Optional Tools</div>
                <div className="tb-feature-checks">
                  {featureItems.map((item) => {
                    const checked = Boolean(enabledFeatures[item.key]);
                    return (
                      <div key={item.key} className="tb-feature-row">
                        <label className="tb-feature-check-lbl">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleFeature?.(item.key)}
                          />
                          <span>{item.label}</span>
                        </label>
                        {checked && item.onOpen && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              item.onOpen();
                            }}
                            className="tb-feature-open-btn"
                            style={{ color: accentColor }}
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {enabledFeatures.stickers && (
                  <div className="tb-drop-subbox">
                    <div className="tb-drop-title" style={{ marginBottom: 4 }}>
                      Quick Drop Sticker
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {STICKER_PACK.slice(0, 8).map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleAddSticker(emoji)}
                          className="vibes-sticker-btn"
                          style={{ width: 28, height: 28, fontSize: 15 }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3) Style & Sheet Dropdown */}
          <div className="tb-drop-wrap">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'style' ? null : 'style'))}
              className={`tb-btn ${openMenu === 'style' ? 'is-active-pill' : ''}`}
              aria-expanded={openMenu === 'style'}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span className="tb-hide-xs">Style</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {openMenu === 'style' && (
              <div className="tb-dropdown-panel tb-dropdown-wide" role="menu">
                <div className="tb-drop-title">Month &amp; Sheet</div>
                <div className="flex items-center gap-1.5 mb-2.5 flex-wrap">
                  <div className="tb-pill">
                    <Calendar className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <select
                      value={matchedMonth ? matchedMonth.name : ''}
                      onChange={handleMonthChange}
                      className="tb-select"
                      aria-label="Select Month"
                    >
                      {MONTHS.map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name} ({m.name === 'February' ? (state.monthType === 29 ? '29d' : '28d') : `${m.days}d`})
                        </option>
                      ))}
                    </select>
                  </div>
                  {isFebruary && (
                    <button
                      type="button"
                      onClick={handleLeapToggle}
                      className={`tb-leap-btn ${state.monthType === 29 ? 'is-active' : ''}`}
                    >
                      {state.monthType === 29 ? '29d' : '28d'}
                    </button>
                  )}
                  <button type="button" onClick={loadSample} className="tb-btn">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Sample</span>
                  </button>
                  <button type="button" onClick={clearSheet} className="tb-btn">
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>

                <div className="tb-drop-title">Desk Theme</div>
                <div className="flex gap-1.5 flex-wrap mb-2.5">
                  {Object.values(DESK_THEMES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDeskTheme(t.id)}
                      className={`tb-btn ${deskTheme === t.id ? 'is-active-pill' : ''}`}
                    >
                      <span>{t.emoji}</span>
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>

                <div className="tb-drop-title">Palette &amp; Font</div>
                <div className="flex gap-1.5 flex-wrap mb-2.5">
                  <select
                    value={colorPalette}
                    onChange={(e) => setColorPalette(e.target.value)}
                    className="tb-select tb-pill"
                    aria-label="Color Palette"
                  >
                    {Object.values(COLOR_PALETTES).map((pal) => (
                      <option key={pal.id} value={pal.id}>
                        {pal.emoji} {pal.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value)}
                    className="tb-select tb-pill"
                    aria-label="Pen Font"
                  >
                    {Object.values(FONT_STYLES).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.emoji} {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tb-drop-title">Pen Ink</div>
                <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
                  {INK_PALETTES.slice(0, 7).map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setInkColor(p.color)}
                      title={p.name}
                      aria-label={p.name}
                      className={`tb-ink-dot ${inkColor?.toLowerCase() === p.color.toLowerCase() ? 'is-selected' : ''}`}
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                </div>

                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenSettings();
                    }}
                    className="tb-btn w-full justify-center"
                  >
                    <span>All Studio Settings &amp; Shortcuts (⌘K)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 4) Export Dropdown */}
          <div className="tb-drop-wrap">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'export' ? null : 'export'))}
              className={`tb-print-btn ${openMenu === 'export' ? 'is-active-pill' : ''}`}
              aria-expanded={openMenu === 'export'}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="tb-hide-xs">Export</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>

            {openMenu === 'export' && (
              <div className="tb-dropdown-panel tb-dropdown-right" role="menu">
                <div className="tb-drop-title">Download &amp; Backup</div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    window.print();
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print / Save PDF</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (svgRef.current) {
                      exportToPNG(svgRef.current, `${fileSlug}-a4-habit-tracker.png`, activeDesk.paperBg);
                      onNotify?.({ text: 'Exported A4 PNG (3508 × 2480)' });
                    }
                    setOpenMenu(null);
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG (300 DPI)</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (svgRef.current) {
                      exportToSVG(svgRef.current, `${fileSlug}-a4-habit-tracker.svg`);
                      onNotify?.({ text: 'Exported Vector SVG' });
                    }
                    setOpenMenu(null);
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Download className="w-3.5 h-3.5" />
                    <span>Vector SVG</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenStory?.();
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>9:16 Story Recap</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onExportBackup?.();
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON Backup</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    backupFileRef.current?.click();
                  }}
                  className="cmd-item-btn"
                >
                  <span className="cmd-item-left">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore JSON</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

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
            onRestoreBackup?.(String(reader.result || ''), 'replace');
          };
          reader.readAsText(file);
          e.target.value = '';
        }}
      />
    </header>
  );
}
