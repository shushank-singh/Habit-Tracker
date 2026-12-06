import { formatLocalDateKey } from './dateTime';

export const TASKS_LOCAL_KEY = 'habit_tracker_a3_tasks_v1';
const LEGACY_TASKS_KEY = 'habit_tracker_azurtask_v1';

function deriveTaskDateKey(task) {
  if (typeof task?.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.dateKey)) {
    return task.dateKey;
  }
  if (task?.createdAt) {
    const parsed = new Date(task.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return formatLocalDateKey(parsed);
    }
  }
  return formatLocalDateKey(new Date());
}

export function loadLocalTasks() {
  try {
    const raw = localStorage.getItem(TASKS_LOCAL_KEY) || localStorage.getItem(LEGACY_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((t) => ({
      ...t,
      dateKey: deriveTaskDateKey(t),
      habitIdx:
        typeof t.habitIdx === 'number' && t.habitIdx >= 0 && t.habitIdx < 10
          ? t.habitIdx
          : null,
    }));
  } catch {
    return [];
  }
}

export function saveLocalTasks(tasks) {
  try {
    localStorage.setItem(TASKS_LOCAL_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.warn('Failed to save tasks:', err);
  }
}

export function exportTasksToCSV(tasks, dailyHabits = []) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['Date', 'Title', 'Habit', 'Completed', 'Important', 'MyDay', 'DueDate', 'CreatedAt'].join(','),
    ...(tasks || []).map((t) => {
      const habitName =
        typeof t.habitIdx === 'number' ? dailyHabits[t.habitIdx]?.name || '' : '';
      return [
        escape(t.dateKey || ''),
        escape(t.title),
        escape(habitName),
        t.completed ? 'true' : 'false',
        t.important ? 'true' : 'false',
        t.myDay ? 'true' : 'false',
        escape(t.dueDate || ''),
        escape(t.createdAt || ''),
      ].join(',');
    }),
  ];

  const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `my-day-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
