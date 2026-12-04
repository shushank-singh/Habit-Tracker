import React, { useState, useRef } from 'react';
import {
  X,
  History,
  Plus,
  CheckCircle2,
  Trash2,
  Calendar,
  Sparkles,
  ArrowRight,
  Download,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import {
  MONTH_LIST,
  getSortedArchiveEntries,
  makeArchiveKey,
  parseMonthIndex,
} from '../utils/archive';
import { getPalette } from '../utils/themes';
import { formatRelativeTimestamp, getTodayParts } from '../utils/dateTime';

export default function MonthArchiveModal({
  isOpen,
  onClose,
  archive,
  colorPalette = 'classic',
  todayDate = new Date(),
  onSelectMonthKey,
  onCreateOrOpenMonth,
  onDeleteMonthKey,
  onExportBackup,
  onRestoreBackup,
}) {
  const currentYear = todayDate.getFullYear();
  const currentCalendarKey = makeArchiveKey(todayDate.getFullYear(), todayDate.getMonth());
  const todayInfo = getTodayParts(todayDate);
  const activeSheet = archive?.sheets?.[archive?.activeKey];

  const [newMonth, setNewMonth] = useState(() => {
    const nextIdx = (parseMonthIndex(activeSheet?.month) + 1) % 12;
    return MONTH_LIST[nextIdx].name;
  });
  const [newYear, setNewYear] = useState(() => {
    const baseYear = Number(activeSheet?.year) || currentYear;
    const currIdx = parseMonthIndex(activeSheet?.month);
    return currIdx === 11 ? baseYear + 1 : baseYear;
  });
  const [carryOverHabits, setCarryOverHabits] = useState(true);
  const [restoreMode, setRestoreMode] = useState('replace');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;
  const entries = getSortedArchiveEntries(archive?.sheets);
  const targetKey = makeArchiveKey(newYear, parseMonthIndex(newMonth));
  const targetExists = Boolean(archive?.sheets?.[targetKey]);

  const yearOptions = [];
  for (let y = currentYear - 2; y <= currentYear + 3; y++) {
    yearOptions.push(y);
  }
  if (!yearOptions.includes(Number(newYear))) {
    yearOptions.push(Number(newYear));
    yearOptions.sort((a, b) => a - b);
  }

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    onCreateOrOpenMonth({
      monthName: newMonth,
      year: Number(newYear),
      carryOver: carryOverHabits,
    });
    onClose();
  };

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Multi-Month Archive"
      >
        {/* Header */}
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${accentColor}1c` }}
            >
              <History className="w-4 h-4" style={{ color: accentColor }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                Multi-Month Archive
              </h2>
              <p className="archive-subtitle">
                Today: {todayInfo.shortDateLabel}, {todayInfo.year} · Preserve past sheets or start fresh
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="archive-count-pill">
              {entries.length} {entries.length === 1 ? 'Month' : 'Months'}
            </span>
            <button
              onClick={onClose}
              className="stats-close-btn"
              aria-label="Close Archive"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="archive-body">
          {/* Create / Jump to Month Form */}
          <form onSubmit={handleCreateSubmit} className="archive-creator-card">
            <div className="archive-creator-head">
              <span className="archive-creator-label">
                <Calendar className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Start or Jump to a Month</span>
              </span>
            </div>

            <div className="archive-creator-row">
              <select
                value={newMonth}
                onChange={(e) => setNewMonth(e.target.value)}
                className="archive-select"
                aria-label="New Month"
              >
                {MONTH_LIST.map((m) => (
                  <option key={`arch-m-${m.name}`} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>

              <select
                value={newYear}
                onChange={(e) => setNewYear(Number(e.target.value))}
                className="archive-select archive-year-select"
                aria-label="New Year"
              >
                {yearOptions.map((y) => (
                  <option key={`arch-y-${y}`} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="archive-create-btn"
                style={{ backgroundColor: accentColor }}
              >
                {targetExists ? (
                  <>
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Open Existing</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Month</span>
                  </>
                )}
              </button>
            </div>

            {!targetExists && (
              <label className="archive-carry-toggle">
                <input
                  type="checkbox"
                  checked={carryOverHabits}
                  onChange={(e) => setCarryOverHabits(e.target.checked)}
                />
                <span>
                  Carry over Daily, Weekly & Monthly habit names from{' '}
                  <strong>{activeSheet?.month || 'current month'}</strong>
                </span>
              </label>
            )}
          </form>

          {/* Saved Months List */}
          <div className="archive-list-head">
            <span className="archive-list-title">Saved Monthly Sheets</span>
            <span className="archive-list-hint">Click any card to open</span>
          </div>

          <div className="archive-grid">
            {entries.map(({ key, sheet, summary }) => {
              const isActive = key === archive.activeKey;
              const isRealCurrentMonth = key === currentCalendarKey;
              return (
                <div
                  key={`arch-card-${key}`}
                  onClick={() => {
                    onSelectMonthKey(key);
                    onClose();
                  }}
                  className={`archive-card ${isActive ? 'is-active' : ''}`}
                  style={isActive ? { borderColor: accentColor } : undefined}
                >
                  <div className="archive-card-top">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-serif italic archive-card-month">
                          {sheet.month || 'Custom'} {sheet.year || ''}
                        </span>
                        {isActive && (
                          <span
                            className="archive-active-badge"
                            style={{
                              color: accentColor,
                              backgroundColor: `${accentColor}1a`,
                            }}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        )}
                        {isRealCurrentMonth && (
                          <span className="archive-current-pill">
                            This Month
                          </span>
                        )}
                      </div>
                      <p className="archive-card-meta">
                        {sheet.monthType || 31}d · {summary.activeHabitsCount} habits ·{' '}
                        {summary.loggedDays}d logged
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {summary.topMood && (
                        <span
                          className="archive-mood-chip"
                          title={`Top mood: ${summary.topMood.label}`}
                        >
                          {summary.topMood.emoji}
                        </span>
                      )}
                      {entries.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMonthKey(key);
                          }}
                          className="archive-del-btn"
                          title={`Delete ${sheet.month} ${sheet.year} from archive`}
                          aria-label={`Delete ${sheet.month} ${sheet.year}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Completion Progress Bar */}
                  <div className="archive-prog-row">
                    <div className="archive-prog-track">
                      <div
                        className="archive-prog-fill"
                        style={{
                          width: `${summary.completionPct}%`,
                          backgroundColor: accentColor,
                        }}
                      />
                    </div>
                    <span className="archive-prog-pct">{summary.completionPct}%</span>
                  </div>

                  <div className="archive-card-foot">
                    <span>
                      <Sparkles className="w-3 h-3 inline mr-1" style={{ color: accentColor }} />
                      {summary.totalDone}/{summary.totalPossible || 0} checks
                    </span>
                    {sheet.updatedAt ? (
                      <span>{formatRelativeTimestamp(sheet.updatedAt, todayDate)}</span>
                    ) : summary.moodCount > 0 ? (
                      <span>{summary.moodCount} moods logged</span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* JSON Backup & Restore Safety Card */}
          <div className="archive-backup-card">
            <div className="archive-backup-head">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <div>
                  <div className="archive-backup-title">JSON Backup & Restore</div>
                  <div className="archive-backup-sub">
                    Save all {entries.length} {entries.length === 1 ? 'month' : 'months'}, moods, stickers & settings locally
                  </div>
                </div>
              </div>
              <select
                value={restoreMode}
                onChange={(e) => setRestoreMode(e.target.value)}
                className="vibes-day-select"
                aria-label="Restore mode"
                title="Choose whether restore replaces all months or merges into current archive"
              >
                <option value="replace">Replace all</option>
                <option value="merge">Merge months</option>
              </select>
            </div>

            <div className="archive-backup-actions">
              <button
                type="button"
                onClick={() => onExportBackup?.()}
                className="archive-backup-btn"
              >
                <Download className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Download Backup (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="archive-backup-btn"
              >
                <Upload className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Restore from .json</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden-file-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const ok = onRestoreBackup?.(String(reader.result || ''), restoreMode);
                    if (ok) onClose();
                  };
                  reader.readAsText(file);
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
