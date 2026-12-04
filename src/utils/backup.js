import {
  sanitizeSheetState,
  getArchiveKeyForSheet,
} from './archive';
import { DESK_THEMES, COLOR_PALETTES } from './themes';

const BACKUP_APP_ID = 'aesthetic-habit-tracker';

/**
 * Download full multi-month archive + studio preferences as a formatted JSON file.
 */
export function exportBackupToJSON({ archive, prefs }) {
  const payload = {
    app: BACKUP_APP_ID,
    version: 1,
    exportedAt: new Date().toISOString(),
    archive,
    prefs,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `habit-tracker-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return Object.keys(archive?.sheets || {}).length;
}

function sanitizePrefs(rawPrefs) {
  if (!rawPrefs || typeof rawPrefs !== 'object') return null;
  const out = {};
  if (typeof rawPrefs.inkColor === 'string' && rawPrefs.inkColor.startsWith('#')) {
    out.inkColor = rawPrefs.inkColor;
  }
  if (rawPrefs.fontStyle === 'handwriting' || rawPrefs.fontStyle === 'clean') {
    out.fontStyle = rawPrefs.fontStyle;
  }
  if (typeof rawPrefs.soundEnabled === 'boolean') {
    out.soundEnabled = rawPrefs.soundEnabled;
  }
  if (rawPrefs.deskTheme && DESK_THEMES[rawPrefs.deskTheme]) {
    out.deskTheme = rawPrefs.deskTheme;
  }
  if (rawPrefs.colorPalette && COLOR_PALETTES[rawPrefs.colorPalette]) {
    out.colorPalette = rawPrefs.colorPalette;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Parse and validate an uploaded JSON backup file.
 * Supports both full multi-month backups and legacy single-sheet JSON objects.
 */
export function parseAndValidateBackup(rawText, fallbackState) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid Habit Tracker backup.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file is empty or malformed.' };
  }

  // Case 1: Full archive backup envelope
  if (parsed.archive && typeof parsed.archive === 'object' && parsed.archive.sheets && typeof parsed.archive.sheets === 'object') {
    const cleanSheets = {};
    Object.entries(parsed.archive.sheets).forEach(([key, rawSheet]) => {
      if (rawSheet && typeof rawSheet === 'object') {
        cleanSheets[key] = sanitizeSheetState(rawSheet, fallbackState);
      }
    });

    const keys = Object.keys(cleanSheets);
    if (keys.length === 0) {
      return { ok: false, error: 'Backup archive contains no valid monthly sheets.' };
    }

    const activeKey = cleanSheets[parsed.archive.activeKey]
      ? parsed.archive.activeKey
      : keys.sort((a, b) => b.localeCompare(a))[0];

    return {
      ok: true,
      archive: { activeKey, sheets: cleanSheets },
      prefs: sanitizePrefs(parsed.prefs),
      monthCount: keys.length,
    };
  }

  // Case 2: Legacy single-sheet object
  if (Array.isArray(parsed.dailyHabits) && typeof parsed.checks === 'object') {
    const cleanSheet = sanitizeSheetState(parsed, fallbackState);
    const key = getArchiveKeyForSheet(cleanSheet);
    return {
      ok: true,
      archive: {
        activeKey: key,
        sheets: { [key]: cleanSheet },
      },
      prefs: sanitizePrefs(parsed.prefs),
      monthCount: 1,
    };
  }

  return {
    ok: false,
    error: 'Unrecognized backup format. Expected a Habit Tracker .json backup file.',
  };
}
