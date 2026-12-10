import { supabase, isSupabaseConfigured } from './supabaseClient';

const TABLE = 'user_habit_data';
export const LAST_SYNC_KEY = 'habit_tracker_last_sync_v1';

export function loadLastSyncAt() {
  try {
    return localStorage.getItem(LAST_SYNC_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLastSyncAt(iso) {
  try {
    if (iso) localStorage.setItem(LAST_SYNC_KEY, iso);
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchCloudSnapshot(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }

  const { data, error } = await supabase
    .from(TABLE)
    .select('archive_json, tasks_json, prefs_json, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data };
}

export async function pushCloudSnapshot(userId, { archive, tasks, prefs }) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase.from(TABLE).upsert(
    {
      user_id: userId,
      archive_json: archive || {},
      tasks_json: Array.isArray(tasks) ? tasks : [],
      prefs_json: prefs || {},
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  saveLastSyncAt(nowIso);
  return { ok: true, updatedAt: nowIso };
}
