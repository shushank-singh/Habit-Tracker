import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import HabitTrackerSheet, {
  SAMPLE_INITIAL_STATE,
  BLANK_INITIAL_STATE,
} from './components/HabitTrackerSheet';
import Toolbar from './components/Toolbar';
import TasksDrawer from './components/TasksDrawer';
import FocusTimerWidget from './components/FocusTimerWidget';
import DashboardPage from './components/DashboardPage';
import { Reveal } from './components/MotionPrimitives';

const ONBOARDED_KEY = 'habit_tracker_onboarded_v1';

const StatsDrawer = lazy(() => import('./components/StatsDrawer'));
const MonthArchiveModal = lazy(() => import('./components/MonthArchiveModal'));
const DailyJournalModal = lazy(() => import('./components/DailyJournalModal'));
const MonthlyRecapModal = lazy(() => import('./components/MonthlyRecapModal'));
const RemindersModal = lazy(() => import('./components/RemindersModal'));
const AccountSyncModal = lazy(() => import('./components/AccountSyncModal'));
const AICoachModal = lazy(() => import('./components/AICoachModal'));
const OnboardingModal = lazy(() => import('./components/OnboardingModal'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
const CommandPaletteModal = lazy(() => import('./components/CommandPaletteModal'));

function getBasePath() {
  if (typeof window === 'undefined') return '';
  const p = window.location.pathname;
  if (p.startsWith('/Habit-Tracker')) return '/Habit-Tracker';
  return '';
}

function getRouteFromLocation() {
  if (typeof window === 'undefined') return 'dashboard';
  const base = getBasePath();
  const path = window.location.pathname.slice(base.length).replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
  const target = hash || path;
  if (target === '/tracker') return 'tracker';
  if (target === '/ai-coach') return 'ai-coach';
  return 'dashboard';
}
import { ZoomIn, ZoomOut, Maximize2, CheckCircle2, RotateCcw, Trophy } from 'lucide-react';
import { PREFS_KEY } from './utils/habitStatus';
import { getCheckStatus } from './utils/habitStatus';
import { evaluateMilestoneBadges } from './utils/gamification';
import { playCelebrationSound } from './utils/audio';
import { getPalette } from './utils/themes';
import { loadLocalTasks, saveLocalTasks } from './utils/tasks';
import {
  useLiveClock,
  getTodayParts,
  formatLocalDateKey,
  getSheetDayDateKey,
  isSheetCurrentMonth,
  getEffectiveDayForSheet,
  formatSheetDayLabel,
} from './utils/dateTime';
import {
  loadReminderSettings,
  saveReminderSettings,
  showHabitNotification,
} from './utils/reminders';
import confetti from 'canvas-confetti';
import {
  loadArchiveStore,
  saveArchiveStore,
  createMonthSheet,
  makeArchiveKey,
  parseMonthIndex,
  getDaysForMonth,
} from './utils/archive';
import {
  exportBackupToJSON,
  parseAndValidateBackup,
} from './utils/backup';
import { supabase, isSupabaseConfigured } from './utils/supabaseClient';
import {
  fetchCloudSnapshot,
  pushCloudSnapshot,
  loadLastSyncAt,
} from './utils/cloudSync';

export default function App() {
  const todayDate = useLiveClock(15000);
  const todayInfo = getTodayParts(todayDate);

  const [archive, setArchive] = useState(() => loadArchiveStore(SAMPLE_INITIAL_STATE));
  const state = archive.sheets[archive.activeKey] || SAMPLE_INITIAL_STATE;
  const isCurrentMonthSheet = isSheetCurrentMonth(state, todayDate);
  const effectiveTodayDay = getEffectiveDayForSheet(state, todayDate);

  const [prefs, setPrefs] = useState(() => {
    const defaults = {
      inkColor: '#1d3557',
      fontStyle: 'handwriting',
      soundEnabled: true,
      hapticsEnabled: true,
      deskTheme: 'light',
      colorPalette: 'classic',
    };
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (saved) return { ...defaults, ...JSON.parse(saved) };
    } catch (e) {
      console.warn('Failed to load prefs:', e);
    }
    return defaults;
  });

  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(() => {
    try {
      return localStorage.getItem(ONBOARDED_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [paletteMode, setPaletteMode] = useState(null); // null | 'palette' | 'shortcuts'
  const [cloudUser, setCloudUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [syncError, setSyncError] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(() => loadLastSyncAt());
  const [isTasksOpen, setIsTasksOpen] = useState(false);
  const [tasks, setTasks] = useState(() => loadLocalTasks());
  const [activeFocusTask, setActiveFocusTask] = useState(null);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [journalInitialDay, setJournalInitialDay] = useState(1);
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [reminders, setReminders] = useState(() => loadReminderSettings());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [timerStatus, setTimerStatus] = useState({
    isRunning: false,
    secondsLeft: 25 * 60,
    mode: 'focus',
    formatted: '25:00',
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeRoute, setActiveRoute] = useState(() => getRouteFromLocation());
  const isCoachOpen = activeRoute === 'ai-coach';
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [toast, setToast] = useState(null);
  const [badgeBanner, setBadgeBanner] = useState(null);

  const navigateTo = useCallback((route) => {
    const nextRoute =
      route === 'tracker' || route === 'ai-coach' ? route : 'dashboard';
    setActiveRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const base = getBasePath();
      const suffix =
        nextRoute === 'tracker'
          ? '/tracker'
          : nextRoute === 'ai-coach'
          ? '/ai-coach'
          : '/';
      const nextUrl = `${base}${suffix}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ route: nextRoute }, '', nextUrl);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setActiveRoute(getRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K (Command Palette), ? (Shortcuts), Esc (Close active overlay)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteMode((m) => (m === 'palette' ? null : 'palette'));
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (!isTyping && e.key === '?') {
        e.preventDefault();
        setPaletteMode((m) => (m === 'shortcuts' ? null : 'shortcuts'));
        return;
      }

      if (e.key !== 'Escape') return;
      if (paletteMode) setPaletteMode(null);
      else if (isSettingsOpen) setIsSettingsOpen(false);
      else if (isOnboardingOpen) setIsOnboardingOpen(false);
      else if (isCoachOpen) navigateTo('dashboard');
      else if (isTasksOpen) setIsTasksOpen(false);
      else if (isJournalOpen) setIsJournalOpen(false);
      else if (isStatsOpen) setIsStatsOpen(false);
      else if (isArchiveOpen) setIsArchiveOpen(false);
      else if (isStoryOpen) setIsStoryOpen(false);
      else if (isRemindersOpen) setIsRemindersOpen(false);
      else if (isSyncModalOpen) setIsSyncModalOpen(false);
      else if (isFocusOpen) setIsFocusOpen(false);
      else if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    paletteMode,
    isSettingsOpen,
    isOnboardingOpen,
    isCoachOpen,
    isTasksOpen,
    isJournalOpen,
    isStatsOpen,
    isArchiveOpen,
    isStoryOpen,
    isRemindersOpen,
    isSyncModalOpen,
    isFocusOpen,
    isMobileMenuOpen,
    navigateTo,
  ]);

  const svgRef = useRef(null);
  const toastTimerRef = useRef(null);
  const badgeTimerRef = useRef(null);
  const seenBadgesRef = useRef({ key: null, ids: new Set() });
  const skipNextAutoPushRef = useRef(false);

  useEffect(() => {
    saveArchiveStore(archive);
  }, [archive]);

  const setState = useCallback((updater) => {
    setArchive((prevArchive) => {
      const currSheet = prevArchive.sheets[prevArchive.activeKey] || SAMPLE_INITIAL_STATE;
      const nextSheet = typeof updater === 'function' ? updater(currSheet) : updater;
      const isExplicitSample =
        typeof updater === 'object' && updater !== null && updater.isSample === true;
      return {
        ...prevArchive,
        sheets: {
          ...prevArchive.sheets,
          [prevArchive.activeKey]: {
            ...nextSheet,
            isSample: isExplicitSample,
            updatedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.warn('Failed to save prefs:', e);
    }
  }, [prefs]);

  useEffect(() => {
    const theme = prefs.deskTheme || 'light';
    document.body.dataset.deskTheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const color =
        theme === 'dark'
          ? '#0f0f12'
          : theme === 'sepia'
          ? '#efe6d5'
          : getPalette(prefs.colorPalette).themeColors.tealBanner;
      meta.setAttribute('content', color);
    }
  }, [prefs.deskTheme, prefs.colorPalette]);

  useEffect(() => {
    saveReminderSettings(reminders);
  }, [reminders]);

  useEffect(() => {
    saveLocalTasks(tasks);
  }, [tasks]);

  // Supabase Auth session listener (only active when .env keys are configured)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setCloudUser(data?.session?.user ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCloudUser(session?.user ?? null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  const handlePushToCloud = useCallback(async ({ silent = false } = {}) => {
    if (!cloudUser?.id || !isOnline) return false;
    setSyncStatus('syncing');
    const res = await pushCloudSnapshot(cloudUser.id, { archive, tasks, prefs });
    if (res.ok) {
      setSyncStatus('synced');
      setSyncError('');
      setLastSyncAt(res.updatedAt);
      if (!silent) showToast({ text: 'Synced local data to Cloud ☁️' });
      return true;
    }
    setSyncStatus('error');
    setSyncError(res.error || 'Failed to sync to cloud');
    if (!silent) showToast({ text: `Cloud sync failed: ${res.error}` });
    return false;
  }, [cloudUser?.id, isOnline, archive, tasks, prefs]);

  const handlePullFromCloud = useCallback(async ({ silent = false } = {}) => {
    if (!cloudUser?.id || !isOnline) return false;
    setSyncStatus('syncing');
    const res = await fetchCloudSnapshot(cloudUser.id);
    if (!res.ok) {
      setSyncStatus('error');
      setSyncError(res.error || 'Failed to fetch cloud data');
      if (!silent) showToast({ text: `Cloud pull failed: ${res.error}` });
      return false;
    }

    if (!res.data) {
      // First time this account connects: seed cloud with local data
      return handlePushToCloud({ silent });
    }

    const { archive_json, tasks_json, prefs_json, updated_at } = res.data;
    skipNextAutoPushRef.current = true;
    if (archive_json && archive_json.sheets && Object.keys(archive_json.sheets).length > 0) {
      setArchive(archive_json);
    }
    if (Array.isArray(tasks_json)) {
      setTasks(tasks_json);
    }
    if (prefs_json && typeof prefs_json === 'object') {
      setPrefs((p) => ({ ...p, ...prefs_json }));
    }
    setSyncStatus('synced');
    setSyncError('');
    if (updated_at) setLastSyncAt(updated_at);
    if (!silent) showToast({ text: 'Loaded latest habits from Cloud ☁️' });
    return true;
  }, [cloudUser?.id, isOnline, handlePushToCloud]);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCloudUser(null);
    setSyncStatus('idle');
    showToast({ text: 'Signed out — continuing in offline mode' });
  };

  // Auto-pull once when user signs in on a device
  useEffect(() => {
    if (!cloudUser?.id || !isOnline) return;
    handlePullFromCloud({ silent: true });
  }, [cloudUser?.id]);

  // Debounced auto-push when signed in & online
  useEffect(() => {
    if (!cloudUser?.id || !isOnline) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }
    const timerId = setTimeout(() => {
      handlePushToCloud({ silent: true });
    }, 2500);
    return () => clearTimeout(timerId);
  }, [archive, tasks, prefs, cloudUser?.id, isOnline]);

  // Auto-mark past days as 'missed' (✕) when a day ends with incomplete habits or sub-tasks
  useEffect(() => {
    const todayKey = todayInfo.dateKey;
    const yesterday = new Date(todayDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = formatLocalDateKey(yesterday);
    const currentMonthKey = makeArchiveKey(todayDate.getFullYear(), todayDate.getMonth());

    // 1. Collect any past-day (sheetKey, habitIdx, day) with incomplete sub-tasks in TasksDrawer
    const taskBuckets = new Map();
    const earliestTaskDayBySheet = new Map();
    (tasks || []).forEach((t) => {
      if (!t.dateKey || t.dateKey >= todayKey) return;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t.dateKey);
      if (!match) return;
      const sheetKey = `${match[1]}-${match[2]}`;
      const day = Number(match[3]);
      const prevMin = earliestTaskDayBySheet.get(sheetKey);
      if (!prevMin || day < prevMin) earliestTaskDayBySheet.set(sheetKey, day);

      if (typeof t.habitIdx !== 'number') return;
      const bucketKey = `${sheetKey}|${t.habitIdx}|${day}`;
      const existing = taskBuckets.get(bucketKey) || {
        sheetKey,
        habitIdx: t.habitIdx,
        day,
        allDone: true,
      };
      if (!t.completed) existing.allDone = false;
      taskBuckets.set(bucketKey, existing);
    });

    const incompletePastTasks = Array.from(taskBuckets.values()).filter((b) => !b.allDone);

    setArchive((prev) => {
      let changed = false;
      const nextSheets = { ...prev.sheets };

      // 1a. Mark incomplete sub-task past habits as 'missed' (✕)
      incompletePastTasks.forEach(({ sheetKey, habitIdx, day }) => {
        const sheet = nextSheets[sheetKey];
        if (!sheet) return;
        const maxDays = sheet.monthType || 31;
        if (day < 1 || day > maxDays) return;
        const habitName = sheet.dailyHabits?.[habitIdx]?.name?.trim();
        if (!habitName) return;

        const cellKey = `${habitIdx}-${day}`;
        const currStatus = getCheckStatus(sheet.checks?.[cellKey]);
        if (currStatus === null || currStatus === 'done') {
          nextSheets[sheetKey] = {
            ...sheet,
            checks: {
              ...(sheet.checks || {}),
              [cellKey]: 'missed',
            },
            updatedAt: Date.now(),
          };
          changed = true;
        }
      });

      // 2. When a day ends, mark all unmarked (null) named daily habits as 'missed' (✕)
      Object.entries(nextSheets).forEach(([sheetKey, sheet]) => {
        if (!sheet || sheet.isSample) return;
        if (sheetKey > currentMonthKey) return;

        const maxDays = sheet.monthType || 31;
        const maxDayToCross =
          sheetKey === currentMonthKey
            ? Math.min(todayDate.getDate() - 1, maxDays)
            : maxDays;
        if (maxDayToCross < 1) return;

        const targetThroughKey =
          sheetKey === currentMonthKey
            ? yesterdayKey
            : `${sheetKey}-${String(maxDayToCross).padStart(2, '0')}`;

        if (sheet.autoCrossedThroughKey && sheet.autoCrossedThroughKey >= targetThroughKey) {
          return;
        }

        const namedHabitIndices = (sheet.dailyHabits || [])
          .map((h, idx) => (h.name?.trim() ? idx : null))
          .filter((idx) => idx !== null);
        if (namedHabitIndices.length === 0) return;

        // Find the earliest day the user interacted with this sheet
        let firstLoggedDay = earliestTaskDayBySheet.get(sheetKey) || null;
        Object.entries(sheet.checks || {}).forEach(([cKey, val]) => {
          if (getCheckStatus(val) === null) return;
          const d = Number(cKey.split('-')[1]);
          if (d >= 1 && d <= maxDayToCross && (!firstLoggedDay || d < firstLoggedDay)) {
            firstLoggedDay = d;
          }
        });
        [sheet.moods, sheet.dailyNotes].forEach((mapObj) => {
          Object.entries(mapObj || {}).forEach(([dKey, val]) => {
            if (!val) return;
            const d = Number(dKey);
            if (d >= 1 && d <= maxDayToCross && (!firstLoggedDay || d < firstLoggedDay)) {
              firstLoggedDay = d;
            }
          });
        });

        let createdDay = null;
        if (sheet.createdAt) {
          const createdKey = formatLocalDateKey(new Date(sheet.createdAt));
          if (createdKey.startsWith(`${sheetKey}-`)) {
            const cDay = Number(createdKey.slice(8, 10));
            if (cDay >= 1 && cDay <= maxDayToCross) createdDay = cDay;
          }
        }

        const startDay = firstLoggedDay
          ? Math.min(firstLoggedDay, createdDay ?? firstLoggedDay)
          : createdDay;
        if (!startDay || startDay > maxDayToCross) return;

        let prevCrossedDay = 0;
        if (
          sheet.autoCrossedThroughKey &&
          sheet.autoCrossedThroughKey.startsWith(`${sheetKey}-`)
        ) {
          prevCrossedDay = Number(sheet.autoCrossedThroughKey.slice(8, 10)) || 0;
        }
        const scanFrom = Math.max(startDay, prevCrossedDay + 1);

        let sheetChecksChanged = false;
        const nextChecks = { ...(sheet.checks || {}) };
        for (let d = scanFrom; d <= maxDayToCross; d++) {
          namedHabitIndices.forEach((hIdx) => {
            const cellKey = `${hIdx}-${d}`;
            if (getCheckStatus(nextChecks[cellKey]) === null) {
              nextChecks[cellKey] = 'missed';
              sheetChecksChanged = true;
            }
          });
        }

        nextSheets[sheetKey] = {
          ...sheet,
          checks: sheetChecksChanged ? nextChecks : sheet.checks,
          autoCrossedThroughKey: targetThroughKey,
          ...(sheetChecksChanged ? { updatedAt: Date.now() } : {}),
        };
        changed = true;
      });

      return changed ? { ...prev, sheets: nextSheets } : prev;
    });
  }, [todayInfo.dateKey, tasks]);

  // Track online/offline status & PWA beforeinstallprompt
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast({ text: 'Back online' });
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast({ text: 'Offline mode — your changes are saved locally' });
    };
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleInstalled = () => {
      setInstallPromptEvent(null);
      showToast({ text: 'Habit Tracker installed as an App!' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  // Check daily browser reminder schedule every 30s
  useEffect(() => {
    if (!reminders.enabled) return;

    const checkReminder = async () => {
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (reminders.lastSentDate === todayKey) return;

      const [targetH, targetM] = (reminders.time || '20:30').split(':').map(Number);
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const targetMins = (targetH || 0) * 60 + (targetM || 0);

      if (nowMins >= targetMins) {
        const sent = await showHabitNotification({
          title: 'Habit Tracker Reminder',
          body: reminders.message || 'Time to fill your Habit Tracker wheel! 🎯',
        });
        setReminders((prev) => ({ ...prev, lastSentDate: todayKey }));
        if (sent) {
          showToast({ text: reminders.message || 'Daily Habit Reminder!' });
        }
      }
    };

    checkReminder();
    const intervalId = setInterval(checkReminder, 30000);
    return () => clearInterval(intervalId);
  }, [reminders.enabled, reminders.time, reminders.message, reminders.lastSentDate]);

  // Detect newly unlocked Milestone Badges without spamming on initial load/month switch
  useEffect(() => {
    const unlockedIds = evaluateMilestoneBadges(state)
      .filter((b) => b.unlocked)
      .map((b) => b.id);

    if (seenBadgesRef.current.key !== archive.activeKey) {
      seenBadgesRef.current = {
        key: archive.activeKey,
        ids: new Set(unlockedIds),
      };
      return;
    }

    const newlyUnlockedId = unlockedIds.find((id) => !seenBadgesRef.current.ids.has(id));
    unlockedIds.forEach((id) => seenBadgesRef.current.ids.add(id));

    if (newlyUnlockedId) {
      const badge = evaluateMilestoneBadges(state).find((b) => b.id === newlyUnlockedId);
      if (badge) {
        if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
        setBadgeBanner(badge);
        playCelebrationSound(prefs.soundEnabled);
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.25 },
          colors: getPalette(prefs.colorPalette).numberBoxColors.slice(0, 5),
        });
        badgeTimerRef.current = setTimeout(() => {
          setBadgeBanner(null);
        }, 5500);
      }
    }
  }, [state, archive.activeKey, prefs.soundEnabled, prefs.colorPalette]);

  const showToast = (payload) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(payload);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const setInkColor = (inkColor) => setPrefs((p) => ({ ...p, inkColor }));
  const setFontStyle = (fontStyle) => setPrefs((p) => ({ ...p, fontStyle }));
  const setSoundEnabled = (soundEnabled) => setPrefs((p) => ({ ...p, soundEnabled }));
  const setHapticsEnabled = (hapticsEnabled) => setPrefs((p) => ({ ...p, hapticsEnabled }));
  const setDeskTheme = (deskTheme) => setPrefs((p) => ({ ...p, deskTheme }));
  const setColorPalette = (colorPalette) => setPrefs((p) => ({ ...p, colorPalette }));

  const handleZoom = (delta) => {
    setZoomLevel((prev) => Math.min(Math.max(Number((prev + delta).toFixed(2)), 0.4), 2.4));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) return false;
    installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice?.outcome === 'accepted') {
      setInstallPromptEvent(null);
      return true;
    }
    return false;
  };

  const handleOpenJournal = useCallback((day) => {
    const fallbackDay = getEffectiveDayForSheet(state, todayDate);
    setJournalInitialDay(typeof day === 'number' ? day : fallbackDay);
    setIsJournalOpen(true);
  }, [state, todayDate]);

  const handleTimerStatusChange = useCallback((info) => {
    if (info?.requestOpen) {
      setIsFocusOpen(true);
      return;
    }
    setTimerStatus((prev) => {
      if (
        prev.isRunning === info.isRunning &&
        prev.secondsLeft === info.secondsLeft &&
        prev.mode === info.mode
      ) {
        return prev;
      }
      return info;
    });
  }, []);

  const handleSelectMonthKey = (key) => {
    const target = archive.sheets?.[key];
    if (!target) return;
    setArchive((prev) => ({ ...prev, activeKey: key }));
    showToast({
      text: `Opened ${target.month || 'Custom'} ${target.year || ''}`.trim(),
    });
  };

  const handleCreateOrOpenMonth = ({ monthName, year, monthType, carryOver = true }) => {
    const safeYear = Number(year) || state.year || new Date().getFullYear();
    const targetKey = makeArchiveKey(safeYear, parseMonthIndex(monthName));
    const existing = archive.sheets?.[targetKey];

    if (existing) {
      setArchive((prev) => ({ ...prev, activeKey: targetKey }));
      showToast({
        text: `Loaded ${existing.month} ${existing.year || safeYear} from archive`,
      });
      return;
    }

    const prevKey = archive.activeKey;
    const newSheet = createMonthSheet({
      monthName,
      year: safeYear,
      monthType: monthType || getDaysForMonth(monthName, safeYear),
      carryOverFrom: carryOver ? state : null,
      blankTemplate: BLANK_INITIAL_STATE,
    });

    setArchive((prev) => ({
      activeKey: targetKey,
      sheets: {
        ...prev.sheets,
        [targetKey]: newSheet,
      },
    }));

    showToast({
      text: carryOver
        ? `Started ${monthName} ${safeYear} (habits carried over)`
        : `Created blank ${monthName} ${safeYear} sheet`,
      undo: () =>
        setArchive((prev) => {
          const nextSheets = { ...prev.sheets };
          delete nextSheets[targetKey];
          return {
            activeKey: nextSheets[prevKey] ? prevKey : Object.keys(nextSheets)[0],
            sheets: nextSheets,
          };
        }),
    });
  };

  const handleJumpToToday = () => {
    const freshNow = new Date();
    const info = getTodayParts(freshNow);
    handleCreateOrOpenMonth({
      monthName: info.monthName,
      year: info.year,
      monthType: info.daysInMonth,
      carryOver: true,
    });
  };

  const handleDeleteMonthKey = (key) => {
    const keys = Object.keys(archive.sheets || {});
    if (keys.length <= 1) return;
    const removedSheet = archive.sheets[key];
    const prevActiveKey = archive.activeKey;
    if (!removedSheet) return;

    setArchive((prev) => {
      const nextSheets = { ...prev.sheets };
      delete nextSheets[key];
      const nextKeys = Object.keys(nextSheets).sort((a, b) => b.localeCompare(a));
      const nextActive = prev.activeKey === key ? nextKeys[0] : prev.activeKey;
      return {
        activeKey: nextActive,
        sheets: nextSheets,
      };
    });

    showToast({
      text: `Removed ${removedSheet.month} ${removedSheet.year || ''} from archive`,
      undo: () =>
        setArchive((prev) => ({
          activeKey: prevActiveKey === key ? key : prev.activeKey,
          sheets: {
            ...prev.sheets,
            [key]: removedSheet,
          },
        })),
    });
  };

  const handleExportBackup = () => {
    const count = exportBackupToJSON({ archive, prefs });
    showToast({
      text: `Exported JSON backup (${count} ${count === 1 ? 'month' : 'months'} + settings)`,
    });
  };

  const handleRestoreBackup = (rawJsonText, mode = 'replace') => {
    const result = parseAndValidateBackup(rawJsonText, SAMPLE_INITIAL_STATE);
    if (!result.ok) {
      showToast({ text: result.error });
      return false;
    }

    const prevArchive = archive;
    const prevPrefs = prefs;

    if (mode === 'merge') {
      const mergedSheets = {
        ...(archive.sheets || {}),
        ...(result.archive.sheets || {}),
      };
      const nextActiveKey = mergedSheets[result.archive.activeKey]
        ? result.archive.activeKey
        : archive.activeKey;
      setArchive({
        activeKey: nextActiveKey,
        sheets: mergedSheets,
      });
    } else {
      setArchive(result.archive);
    }

    if (result.prefs) {
      setPrefs((p) => ({ ...p, ...result.prefs }));
    }

    showToast({
      text:
        mode === 'merge'
          ? `Merged ${result.monthCount} ${result.monthCount === 1 ? 'month' : 'months'} from backup`
          : `Restored ${result.monthCount} ${result.monthCount === 1 ? 'month' : 'months'} from backup`,
      undo: () => {
        setArchive(prevArchive);
        setPrefs(prevPrefs);
      },
    });
    return true;
  };

  return (
    <div className="app-shell" data-desk-theme={prefs.deskTheme || 'light'}>
      {/* Top Studio Navigation & Controls */}
      <Toolbar
        state={state}
        setState={setState}
        inkColor={prefs.inkColor}
        setInkColor={setInkColor}
        fontStyle={prefs.fontStyle}
        setFontStyle={setFontStyle}
        soundEnabled={prefs.soundEnabled}
        setSoundEnabled={setSoundEnabled}
        deskTheme={prefs.deskTheme || 'light'}
        setDeskTheme={setDeskTheme}
        colorPalette={prefs.colorPalette || 'classic'}
        setColorPalette={setColorPalette}
        archiveCount={Object.keys(archive.sheets || {}).length}
        onOpenArchive={() => setIsArchiveOpen(true)}
        onSwitchMonth={handleCreateOrOpenMonth}
        onJumpToToday={handleJumpToToday}
        todayDate={todayDate}
        isCurrentMonthSheet={isCurrentMonthSheet}
        onOpenJournal={() => handleOpenJournal(effectiveTodayDay)}
        journalCount={Object.values(state.dailyNotes || {}).filter((t) => t?.trim()).length}
        isFocusOpen={isFocusOpen}
        onToggleFocus={() => setIsFocusOpen((o) => !o)}
        timerStatus={timerStatus}
        onExportBackup={handleExportBackup}
        onRestoreBackup={handleRestoreBackup}
        onOpenStory={() => setIsStoryOpen(true)}
        onOpenTasks={() => setIsTasksOpen(true)}
        pendingTasksCount={tasks.filter(
          (t) =>
            (t.dateKey || todayInfo.dateKey) ===
              getSheetDayDateKey(state, effectiveTodayDay, todayDate) && !t.completed
        ).length}
        onOpenReminders={() => setIsRemindersOpen(true)}
        remindersEnabled={reminders.enabled}
        onOpenSync={() => setIsSyncModalOpen(true)}
        onOpenCoach={() => navigateTo('ai-coach')}
        onOpenSettings={() => setIsSettingsOpen(true)}
        activeView={activeRoute}
        onChangeView={navigateTo}
        cloudUser={cloudUser}
        syncStatus={syncStatus}
        isOnline={isOnline}
        canInstall={Boolean(installPromptEvent)}
        onInstallApp={handleInstallApp}
        onOpenStats={() => setIsStatsOpen(true)}
        onNotify={showToast}
        svgRef={svgRef}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      {/* Main Desk Workspace */}
      <main className="app-main">
        {activeRoute !== 'tracker' ? (
          <DashboardPage
            state={state}
            tasks={tasks}
            archive={archive}
            todayDate={todayDate}
            cloudUser={cloudUser}
            isOnline={isOnline}
            colorPalette={prefs.colorPalette || 'classic'}
            onOpenSheet={() => navigateTo('tracker')}
            onOpenCoach={() => navigateTo('ai-coach')}
            onOpenTasks={() => setIsTasksOpen(true)}
            onOpenFocus={() => setIsFocusOpen(true)}
            onOpenJournal={() => handleOpenJournal(effectiveTodayDay)}
            onOpenStats={() => setIsStatsOpen(true)}
            onOpenArchive={() => setIsArchiveOpen(true)}
            onOpenStory={() => setIsStoryOpen(true)}
            onOpenSync={() => setIsSyncModalOpen(true)}
          />
        ) : (
          <>
            {/* Full A4 Landscape Sheet (Same on Desktop, Tablet & Mobile) */}
            <div className="sheet-viewport-wrapper">
              <Reveal
                y={10}
                duration={0.42}
                className="paper-page"
                style={{
                  '--zoom': zoomLevel,
                }}
              >
                <HabitTrackerSheet
                  state={state}
                  setState={setState}
                  tasks={tasks}
                  inkColor={prefs.inkColor}
                  fontStyle={prefs.fontStyle}
                  soundEnabled={prefs.soundEnabled}
                  hapticsEnabled={prefs.hapticsEnabled !== false}
                  deskTheme={prefs.deskTheme || 'light'}
                  colorPalette={prefs.colorPalette || 'classic'}
                  todayDate={todayDate}
                  svgRef={svgRef}
                  onCellHover={setHoveredCell}
                  onNotify={showToast}
                  onOpenJournal={handleOpenJournal}
                />
              </Reveal>
            </div>

            {/* Bottom-Left Live Cell Readout / Subtle Today Readout (Desktop >= 768px) */}
            <div className="no-print floating-status-pill">
              {hoveredCell ? (
                <>
                  <span
                    className="status-dot"
                    style={{ backgroundColor: hoveredCell.color }}
                  />
                  <span className="status-text">
                    <strong>
                      Day {hoveredCell.day} ({formatSheetDayLabel(state, hoveredCell.day, { weekday: 'short', month: 'short', day: 'numeric' }, todayDate)})
                    </strong>{' '}
                    · {hoveredCell.habitName}
                    {hoveredCell.status === 'done' && (
                      <span style={{ color: '#054a29', fontWeight: 700 }}> · Completed ✓</span>
                    )}
                    {hoveredCell.status === 'missed' && (
                      <span style={{ color: '#b91c1c', fontWeight: 700 }}> · Not completed ✕</span>
                    )}
                    {hoveredCell.status === 'freeze' && (
                      <span style={{ color: '#0284c7', fontWeight: 700 }}> · Streak Shield ❄️</span>
                    )}
                  </span>
                </>
              ) : (() => {
                const activeHabits = (state.dailyHabits || []).filter((h) => h.name?.trim());
                const todayDoneCount = isCurrentMonthSheet
                  ? activeHabits.filter(
                      (h) => getCheckStatus(state.checks?.[`${state.dailyHabits.indexOf(h)}-${effectiveTodayDay}`]) === 'done'
                    ).length
                  : 0;
                return (
                  <span className="status-text-muted">
                    <strong>{todayInfo.shortDateLabel}</strong>
                    {isCurrentMonthSheet && activeHabits.length > 0
                      ? ` · ${todayDoneCount}/${activeHabits.length} today ✓`
                      : ''}
                    {' · Click cell to cycle ✓ / ✕ / ❄️ · Right-click for ❄️'}
                  </span>
                );
              })()}
            </div>

            {/* Bottom-Right Frosted Zoom Dock */}
            <div className="no-print floating-zoom-dock">
              <button
                onClick={() => handleZoom(-0.2)}
                className="zoom-btn"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleResetZoom}
                className="zoom-readout"
                title="Reset Zoom to 100%"
              >
                {Math.round(zoomLevel * 100)}%
              </button>
              <button
                onClick={() => handleZoom(0.2)}
                className="zoom-btn"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className="zoom-divider" />
              <button
                onClick={handleResetZoom}
                className="zoom-btn"
                title="Fit Page"
                aria-label="Fit Page"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}

        {/* Floating AI Habit Coach Button */}
        <button
          type="button"
          onClick={() => navigateTo('ai-coach')}
          className="no-print floating-coach-fab"
          title="Open AI Habit Coach (/ai-coach)"
          aria-label="Open AI Habit Coach"
        >
          <span aria-hidden="true">🤖</span>
          <span>AI Coach</span>
        </button>
      </main>

      {/* Achievement Unlocked Banner */}
      {badgeBanner && (
        <div className="no-print badge-unlock-toast" role="status">
          <span className="badge-unlock-emoji">{badgeBanner.icon}</span>
          <div className="min-w-0">
            <div className="badge-unlock-eyebrow">
              <Trophy className="w-3 h-3" style={{ color: badgeBanner.color }} />
              <span>Milestone Unlocked!</span>
            </div>
            <div className="badge-unlock-name">{badgeBanner.title}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setBadgeBanner(null);
              setIsStatsOpen(true);
            }}
            className="toast-undo-btn"
          >
            View
          </button>
        </div>
      )}

      {/* Subtle Toast Feedback (with Undo) */}
      {toast && (
        <div className="no-print toast-pill" role="status">
          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: '#1D9589' }} />
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              onClick={() => {
                toast.undo();
                setToast(null);
              }}
              className="toast-undo-btn"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}

      {/* Side Stats Drawer */}
      <Suspense fallback={null}>
      <StatsDrawer
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        state={state}
        archive={archive}
        todayDate={todayDate}
        onSelectMonthKey={handleSelectMonthKey}
        onOpenStory={() => {
          setIsStatsOpen(false);
          setIsStoryOpen(true);
        }}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
      />

      {/* Monthly Recap Story (9:16 Shareable Card) Modal */}
      <MonthlyRecapModal
        isOpen={isStoryOpen}
        onClose={() => setIsStoryOpen(false)}
        state={state}
        inkColor={prefs.inkColor}
        fontStyle={prefs.fontStyle}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        onNotify={showToast}
      />

      {/* AI Habit Coach Modal */}
      <AICoachModal
        isOpen={isCoachOpen}
        onClose={() => navigateTo('dashboard')}
        state={state}
        setState={setState}
        tasks={tasks}
        setTasks={setTasks}
        todayDate={todayDate}
        isOnline={isOnline}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        onNotify={showToast}
      />

      {/* PWA App Install & Browser Reminders Modal */}
      <RemindersModal
        isOpen={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
        reminders={reminders}
        setReminders={setReminders}
        isOnline={isOnline}
        canInstall={Boolean(installPromptEvent)}
        onInstallApp={handleInstallApp}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
        onNotify={showToast}
      />

      {/* AI Habit Coach Modal */}
      <AICoachModal
        isOpen={isCoachOpen}
        onClose={() => navigateTo('dashboard')}
        state={state}
        setState={setState}
        tasks={tasks}
        setTasks={setTasks}
        todayDate={todayDate}
        isOnline={isOnline}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        onNotify={showToast}
      />

      {/* Cloud Sync & Account Modal */}
      <AccountSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        user={cloudUser}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncAt={lastSyncAt}
        isOnline={isOnline}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
        onPushSync={() => handlePushToCloud({ silent: false })}
        onPullSync={() => handlePullFromCloud({ silent: false })}
        onSignOut={handleSignOut}
        onNotify={showToast}
      />

      {/* AI Habit Coach Modal */}
      <AICoachModal
        isOpen={isCoachOpen}
        onClose={() => navigateTo('dashboard')}
        state={state}
        setState={setState}
        tasks={tasks}
        setTasks={setTasks}
        todayDate={todayDate}
        isOnline={isOnline}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        onNotify={showToast}
      />

      {/* My Day & Habit Sub-Tasks Drawer */}
      <TasksDrawer
        isOpen={isTasksOpen}
        onClose={() => setIsTasksOpen(false)}
        state={state}
        setState={setState}
        tasks={tasks}
        setTasks={setTasks}
        soundEnabled={prefs.soundEnabled}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
        onStartFocusForTask={(task, day) => {
          setIsTasksOpen(false);
          setActiveFocusTask({
            id: task.id,
            title: task.title,
            habitIdx: task.habitIdx,
            day,
          });
          setIsFocusOpen(true);
          showToast({ text: `Focus Studio ready for "${task.title}"` });
        }}
        onNotify={showToast}
      />

      {/* AI Habit Coach Modal */}
      <AICoachModal
        isOpen={isCoachOpen}
        onClose={() => navigateTo('dashboard')}
        state={state}
        setState={setState}
        tasks={tasks}
        setTasks={setTasks}
        todayDate={todayDate}
        isOnline={isOnline}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        onNotify={showToast}
      />

      {/* Multi-Month Archive Modal */}
      <MonthArchiveModal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        archive={archive}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
        onSelectMonthKey={handleSelectMonthKey}
        onCreateOrOpenMonth={handleCreateOrOpenMonth}
        onDeleteMonthKey={handleDeleteMonthKey}
        onExportBackup={handleExportBackup}
        onRestoreBackup={handleRestoreBackup}
      />

      {/* Daily Journal & Reflections Modal */}
      <DailyJournalModal
        isOpen={isJournalOpen}
        onClose={() => setIsJournalOpen(false)}
        initialDay={journalInitialDay}
        state={state}
        setState={setState}
        inkColor={prefs.inkColor}
        fontStyle={prefs.fontStyle}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
      />

      {/* Built-in Pomodoro / Focus Timer Widget */}
      <FocusTimerWidget
        isOpen={isFocusOpen}
        onClose={() => setIsFocusOpen(false)}
        state={state}
        setState={setState}
        soundEnabled={prefs.soundEnabled}
        colorPalette={prefs.colorPalette || 'classic'}
        todayDate={todayDate}
        activeFocusTask={activeFocusTask}
        onClearFocusTask={() => setActiveFocusTask(null)}
        onCompleteFocusTask={(taskId) => {
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, completed: true } : t))
          );
          setActiveFocusTask(null);
        }}
        onNotify={showToast}
        onTimerStatusChange={handleTimerStatusChange}
      />

      {/* First-Run 3-Step Onboarding */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        state={state}
        setState={setState}
        prefs={prefs}
        setPrefs={setPrefs}
        reminders={reminders}
        setReminders={setReminders}
        onNotify={showToast}
      />

      {/* Organized Studio Settings */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        prefs={prefs}
        setPrefs={setPrefs}
        cloudUser={cloudUser}
        canInstall={Boolean(installPromptEvent)}
        onInstallApp={handleInstallApp}
        onOpenSync={() => setIsSyncModalOpen(true)}
        onOpenReminders={() => setIsRemindersOpen(true)}
        onExportBackup={handleExportBackup}
        onRestoreBackup={handleRestoreBackup}
        onReplayOnboarding={() => setIsOnboardingOpen(true)}
      />

      {/* Command Palette (Cmd/Ctrl+K) & Keyboard Shortcuts (?) */}
      <CommandPaletteModal
        isOpen={Boolean(paletteMode)}
        mode={paletteMode || 'palette'}
        onClose={() => setPaletteMode(null)}
        colorPalette={prefs.colorPalette || 'classic'}
        actions={[
          { id: 'go-overview', icon: '✨', label: 'Go to Overview Dashboard', group: 'Route', run: () => navigateTo('dashboard') },
          { id: 'go-tracker', icon: '📄', label: 'Go to A3 Habit Tracker Sheet', group: 'Route', run: () => navigateTo('tracker') },
          { id: 'go-coach', icon: '🤖', label: 'Open AI Habit Coach', group: 'Route', run: () => navigateTo('ai-coach') },
          { id: 'open-tasks', icon: '✅', label: 'Open My Day Tasks', group: 'Drawer', run: () => setIsTasksOpen(true) },
          { id: 'open-focus', icon: '🍅', label: 'Toggle Pomodoro Focus Studio', group: 'Widget', run: () => setIsFocusOpen((o) => !o) },
          { id: 'open-journal', icon: '📝', label: 'Open Daily Journal', group: 'Modal', run: () => handleOpenJournal(effectiveTodayDay) },
          { id: 'open-stats', icon: '📊', label: 'Open Study Analytics', group: 'Drawer', run: () => setIsStatsOpen(true) },
          { id: 'open-archive', icon: '🗓️', label: 'Open Multi-Month Archive', group: 'Modal', run: () => setIsArchiveOpen(true) },
          { id: 'open-story', icon: '📸', label: 'Generate 9:16 Story Recap', group: 'Export', run: () => setIsStoryOpen(true) },
          { id: 'open-settings', icon: '⚙️', label: 'Open Studio Settings', group: 'Prefs', run: () => setIsSettingsOpen(true) },
          { id: 'open-sync', icon: '☁️', label: 'Open Cloud Sync & Account', group: 'Sync', run: () => setIsSyncModalOpen(true) },
          { id: 'toggle-dark', icon: '🌙', label: 'Toggle Light / Dark Desk Theme', group: 'Theme', run: () => setDeskTheme(prefs.deskTheme === 'dark' ? 'light' : 'dark') },
          { id: 'export-json', icon: '💾', label: 'Export Full JSON Backup', group: 'Export', run: handleExportBackup },
        ]}
      />
      </Suspense>
    </div>
  );
}
