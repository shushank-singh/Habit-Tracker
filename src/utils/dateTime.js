import { useState, useEffect } from 'react';
import { getDaysForMonth, parseMonthIndex } from './archive';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayParts(date = new Date()) {
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const monthName = MONTH_NAMES[monthIndex];
  const day = date.getDate();

  return {
    now: date,
    year,
    monthIndex,
    monthName,
    day,
    daysInMonth: getDaysForMonth(monthName, year),
    dateKey: formatLocalDateKey(date),
    weekdayShort: date.toLocaleDateString(undefined, { weekday: 'short' }),
    weekdayLong: date.toLocaleDateString(undefined, { weekday: 'long' }),
    monthShort: date.toLocaleDateString(undefined, { month: 'short' }),
    timeShort: date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }),
    timeWithSeconds: date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    }),
    shortDateLabel: date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
    fullDateLabel: date.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

export function isSheetCurrentMonth(sheet, date = new Date()) {
  if (!sheet) return false;
  const sheetMonthIdx = parseMonthIndex(sheet.month);
  if (sheetMonthIdx !== date.getMonth()) return false;
  const sheetYear = sheet.year ? Number(sheet.year) : date.getFullYear();
  return sheetYear === date.getFullYear();
}

export function getEffectiveDayForSheet(sheet, date = new Date()) {
  const maxDays = sheet?.monthType || 31;
  if (isSheetCurrentMonth(sheet, date)) {
    return Math.min(Math.max(1, date.getDate()), maxDays);
  }
  return 1;
}

export function getSheetDayDateKey(sheet, day, fallbackDate = new Date()) {
  const safeYear = Number(sheet?.year) || fallbackDate.getFullYear();
  const safeMonthIdx = sheet?.month
    ? parseMonthIndex(sheet.month)
    : fallbackDate.getMonth();
  const safeDay = Math.max(1, Number(day) || 1);
  return `${safeYear}-${String(safeMonthIdx + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function formatSheetDayLabel(
  sheet,
  day,
  options = { weekday: 'short', month: 'short', day: 'numeric' },
  fallbackDate = new Date()
) {
  const safeYear = Number(sheet?.year) || fallbackDate.getFullYear();
  const safeMonthIdx = sheet?.month
    ? parseMonthIndex(sheet.month)
    : fallbackDate.getMonth();
  const d = new Date(safeYear, safeMonthIdx, Math.max(1, Number(day) || 1));
  if (Number.isNaN(d.getTime())) return `Day ${day}`;
  return d.toLocaleDateString(undefined, options);
}

export function getTimeGreeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatRelativeTimestamp(input, now = new Date()) {
  if (!input) return '';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';

  const timeStr = d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  const targetKey = formatLocalDateKey(d);
  const todayKey = formatLocalDateKey(now);
  if (targetKey === todayKey) {
    return `Today · ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (targetKey === formatLocalDateKey(yesterday)) {
    return `Yesterday · ${timeStr}`;
  }

  const dateStr = d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  return `${dateStr} · ${timeStr}`;
}

export function formatTime24To12(timeStr = '20:30') {
  const [rawH, rawM] = String(timeStr || '20:30').split(':').map(Number);
  const h = Number.isFinite(rawH) ? rawH : 20;
  const m = Number.isFinite(rawM) ? rawM : 30;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function getNextReminderInfo(timeStr = '20:30', lastSentDate = '', now = new Date()) {
  const [rawH, rawM] = String(timeStr || '20:30').split(':').map(Number);
  const targetH = Number.isFinite(rawH) ? rawH : 20;
  const targetM = Number.isFinite(rawM) ? rawM : 30;
  const todayKey = formatLocalDateKey(now);
  const formattedTime = formatTime24To12(timeStr);

  const target = new Date(now);
  target.setHours(targetH, targetM, 0, 0);

  if (lastSentDate === todayKey || now >= target) {
    target.setDate(target.getDate() + 1);
    const diffMins = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60000));
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    const prefix = lastSentDate === todayKey ? 'Sent today' : 'Passed for today';
    return {
      statusLabel: `${prefix} · Next tomorrow at ${formattedTime} (${hrs}h ${mins}m)`,
      isUpcomingToday: false,
    };
  }

  const diffMins = Math.max(0, Math.round((target.getTime() - now.getTime()) / 60000));
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  const countdown = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return {
    statusLabel: `Next today in ${countdown} (at ${formattedTime})`,
    isUpcomingToday: true,
  };
}

/**
 * React hook returning a live Date synced to the system clock,
 * tab visibility, and window focus.
 */
export function useLiveClock(intervalMs = 15000) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const sync = () => setNow(new Date());
    const id = setInterval(sync, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);

  return now;
}
