import { getCheckStatus } from './habitStatus';
import { computeHabitStreakStats } from './gamification';
import { getSheetDayDateKey, isSheetCurrentMonth } from './dateTime';

/**
 * Builds a structured summary of the user's current month sheet & today's tasks
 * so both the offline coach and optional live LLM can give specific advice.
 */
export function buildCoachContext(state, tasks = [], todayDate = new Date()) {
  const totalDays = state?.monthType || 31;
  const isCurrent = isSheetCurrentMonth(state, todayDate);
  const currentDay = isCurrent
    ? Math.min(Math.max(1, todayDate.getDate()), totalDays)
    : totalDays;

  const habitStats = (state?.dailyHabits || [])
    .map((h, idx) => {
      if (!h.name?.trim()) return null;
      const stats = computeHabitStreakStats(idx, state?.checks, totalDays);
      let elapsedDone = 0;
      let elapsedMissed = 0;
      for (let d = 1; d <= currentDay; d++) {
        const s = getCheckStatus(state?.checks?.[`${idx}-${d}`]);
        if (s === 'done') elapsedDone++;
        else if (s === 'missed') elapsedMissed++;
      }
      const pacePct = currentDay > 0 ? Math.round((elapsedDone / currentDay) * 100) : 0;
      return {
        idx,
        num: h.num || `${idx + 1}`,
        name: h.name.trim(),
        pacePct,
        elapsedDone,
        elapsedMissed,
        ...stats,
      };
    })
    .filter(Boolean);

  const todayKey = getSheetDayDateKey(state, currentDay, todayDate);
  const todayTasks = (tasks || []).filter((t) => (t.dateKey || todayKey) === todayKey);
  const pendingTodayTasks = todayTasks.filter((t) => !t.completed);
  const completedTodayTasks = todayTasks.filter((t) => t.completed);

  const todayHabitsDone = habitStats.filter(
    (h) => getCheckStatus(state?.checks?.[`${h.idx}-${currentDay}`]) === 'done'
  );
  const todayHabitsRemaining = habitStats.filter(
    (h) => getCheckStatus(state?.checks?.[`${h.idx}-${currentDay}`]) !== 'done'
  );

  const sortedByPace = [...habitStats].sort((a, b) => b.pacePct - a.pacePct);
  const strongest = sortedByPace[0] || null;
  const weakest = sortedByPace[sortedByPace.length - 1] || null;

  const avgPace =
    habitStats.length > 0
      ? Math.round(habitStats.reduce((s, h) => s + h.pacePct, 0) / habitStats.length)
      : 0;

  return {
    month: state?.month || 'This Month',
    year: state?.year || todayDate.getFullYear(),
    currentDay,
    totalDays,
    isCurrentMonth: isCurrent,
    habitCount: habitStats.length,
    avgPace,
    strongest,
    weakest,
    habitStats,
    todayHabitsDone,
    todayHabitsRemaining,
    todayTasksTotal: todayTasks.length,
    completedTodayTasks,
    pendingTodayCount: pendingTodayTasks.length,
    pendingTodayTasks,
  };
}

/**
 * Turns a free-form goal sentence into a clean short habit bar title (<= 42 chars).
 */
export function extractHabitTitle(goalText = '') {
  let clean = String(goalText || '').trim();
  clean = clean.replace(
    /^(i want to|i'd like to|help me|build a habit of|build|create|start|develop)\s+/i,
    ''
  );
  clean = clean.split(/[.!?\n]/)[0].trim();
  if (clean.length > 42) {
    clean = `${clean.slice(0, 39).trim()}...`;
  }
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Daily Focus Habit';
}

/**
 * Science-based offline habit plan generator (Atomic Habits + Habit Stacking + Implementation Intentions).
 */
export function generateOfflineSciencePlan({
  goal,
  dailyTime = '15 minutes',
  timeOfDay = 'Morning',
  routine = '',
  blockers = [],
}) {
  const cleanGoal = goal.trim() || 'Build a consistent daily habit';
  const anchor = routine.trim() || `start my ${timeOfDay.toLowerCase()} routine`;
  const blockerText =
    blockers.length > 0 ? blockers.join(', ') : 'lost momentum';

  return [
    `**Identity Anchor**: "I am the type of person who shows up for ${cleanGoal} every single day, even for ${dailyTime}."`,
    `**Habit Stacking**: After I ${anchor}, I will immediately do "${cleanGoal}" for ${dailyTime}.`,
    `**Implementation Intention**: At ${timeOfDay}, I will complete a 2-minute starter version first so friction never wins.`,
    `**Obstacle Shield (${blockerText})**: If I feel ${blockers[0] || 'low energy'}, I will cut the session in half instead of skipping — never miss twice.`,
    `**Week-by-Week Progression**: Week 1 = ${dailyTime} consistency (5/7 days) → Week 2 = lock trigger cue → Week 3–4 = protect streak with My Day sub-tasks.`,
  ].join('\n');
}

export async function askDocuMindSciencePlan({
  ctx,
  goal,
  dailyTime,
  timeOfDay,
  routine,
  blockers,
}) {
  const prompt = [
    `Create a concise, science-based Atomic Habits plan.`,
    `Goal: ${goal}`,
    `Daily commitment: ${dailyTime || '15 minutes'}`,
    `Preferred time: ${timeOfDay || 'Any time'}`,
    `Current daily routine anchor: ${routine || 'Not specified'}`,
    `Past blockers: ${blockers.length ? blockers.join(', ') : 'None specified'}`,
    `User's current tracker pace: ${ctx.avgPace}% across ${ctx.habitCount} habits.`,
    `Format cleanly with 4 short sections using **bold** headers: **Identity Anchor**, **Habit Stacking Cue**, **Blocker Fix**, and **Week 1–4 Plan**.`,
  ].join('\n');

  const res = await fetch(DOCUMIND_ASK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: prompt }),
  });
  if (!res.ok) throw new Error(`DocuMind API error (${res.status})`);
  const data = await res.json();
  const text = (data?.answer ?? data?.reply ?? data?.response ?? data?.text ?? '')
    .toString()
    .trim();
  if (!text) throw new Error('Empty response');
  return text;
}

/**
 * Generates instant, data-backed coaching insights 100% offline.
 */
export function generateOfflineCoaching(ctx, question = '') {
  if (ctx.habitCount === 0) {
    return {
      headline: 'Start by naming 3–5 core daily habits',
      summary:
        'Click any colored bar on the left of your sheet to add habits like Deep Study, DSA Practice, or Exercise. Once you log 1–2 days, I will analyze your streaks and weak spots.',
      tips: [
        'Keep your first 3 habits small and specific (e.g. "Read 10 pages" instead of "Read more").',
        'Use My Day Tasks to break big habits into concrete daily sub-tasks.',
      ],
    };
  }

  const q = question.trim().toLowerCase();
  if (q.includes('today') || q.includes('focus') || q.includes('plan')) {
    const topPending = ctx.pendingTodayTasks.slice(0, 3).map((t) => `"${t.title}"`);
    const weakestName = ctx.weakest?.name || 'your hardest habit';
    return {
      headline: `Day ${ctx.currentDay} Action Plan`,
      summary:
        ctx.pendingTodayCount > 0
          ? `You have ${ctx.pendingTodayCount} pending sub-task${ctx.pendingTodayCount === 1 ? '' : 's'} today (${topPending.join(', ')}). Knock out the smallest one in a 25-minute Focus Sprint first.`
          : `All today's sub-tasks are clear! Prioritize "${weakestName}" (${ctx.weakest?.pacePct ?? 0}% pace) before evening so it doesn't get auto-crossed at midnight.`,
      tips: [
        `Protect your best streak: "${ctx.strongest?.name}" (${ctx.strongest?.bestStreak || 0}d best).`,
        'Use the 25m Focus Studio timer to auto-tick a habit as soon as you finish.',
      ],
    };
  }

  if (q.includes('weak') || q.includes('miss') || q.includes('fix')) {
    const weakList = [...ctx.habitStats]
      .sort((a, b) => a.pacePct - b.pacePct)
      .slice(0, 2)
      .map((h) => `${h.name} (${h.pacePct}%)`);
    return {
      headline: 'Biggest Consistency Bottlenecks',
      summary: `Your lowest-pace habits through Day ${ctx.currentDay} are ${weakList.join(' and ')}. Most missed days happen when a habit is too vague or scheduled too late in the day.`,
      tips: [
        `Break "${ctx.weakest?.name}" into 1 tiny 10-minute sub-task inside My Day Tasks.`,
        'Apply the "Never Miss Twice" rule — if you got a ✕ yesterday, make today non-negotiable.',
      ],
    };
  }

  return {
    headline:
      ctx.avgPace >= 75
        ? `Strong ${ctx.avgPace}% pace through Day ${ctx.currentDay}!`
        : ctx.avgPace >= 45
        ? `Steady ${ctx.avgPace}% pace — room to tighten consistency`
        : `Warming up (${ctx.avgPace}% pace) — focus on 1–2 anchor habits`,
    summary: `Across ${ctx.habitCount} habits in ${ctx.month}, "${ctx.strongest?.name}" leads at ${ctx.strongest?.pacePct}%${
      ctx.weakest && ctx.weakest.idx !== ctx.strongest?.idx
        ? `, while "${ctx.weakest.name}" needs attention at ${ctx.weakest.pacePct}%`
        : ''
    }.`,
    tips: [
      ctx.pendingTodayCount > 0
        ? `Finish your ${ctx.pendingTodayCount} pending My Day task${ctx.pendingTodayCount === 1 ? '' : 's'} before midnight to avoid auto-cross (✕).`
        : 'Add 1–2 concrete sub-tasks under your weakest habit for tomorrow.',
      `Best streak so far: ${Math.max(...ctx.habitStats.map((h) => h.bestStreak), 0)} days.`,
    ],
  };
}

export const DOCUMIND_ASK_URL = 'https://documind-ops.onrender.com/api/ask';

/**
 * Calls the user's DocuMind Ops public /api/ask JSON endpoint with live habit context.
 */
export async function askDocuMindCoach({ ctx, question }) {
  const habitSummary = ctx.habitStats
    .map(
      (h) =>
        `${h.name}: ${h.pacePct}% (${h.elapsedDone} done, ${h.elapsedMissed} missed, best streak ${h.bestStreak}d)`
    )
    .join('; ');

  const pendingList =
    ctx.pendingTodayTasks.map((t) => t.title).join(', ') || 'None';

  const fullPrompt = [
    `You are my Habit & Study Coach.`,
    `Month: ${ctx.month} ${ctx.year} (Day ${ctx.currentDay}/${ctx.totalDays}, Avg Pace: ${ctx.avgPace}%).`,
    `Habits: ${habitSummary || 'No habits named yet'}.`,
    `Pending Today Tasks: ${pendingList}.`,
    `Question: ${question || 'Give me a short weekly review and 2 concrete tips for today.'}`,
  ].join('\n');

  const res = await fetch(DOCUMIND_ASK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: fullPrompt }),
  });

  if (!res.ok) {
    throw new Error(`DocuMind API error (${res.status})`);
  }

  const data = await res.json();
  const text = (
    data?.answer ??
    data?.reply ??
    data?.response ??
    data?.text ??
    data?.output ??
    ''
  )
    .toString()
    .trim();

  if (!text) {
    throw new Error('Empty response from DocuMind');
  }
  return text;
}

/**
 * Optional Live AI call (Gemini API) if user provides their own API key.
 */
export async function askLiveGeminiCoach({ apiKey, ctx, question }) {
  const prompt = `You are a concise, practical Habit & Study Coach.
User's ${ctx.month} ${ctx.year} data (Day ${ctx.currentDay}/${ctx.totalDays}, avg pace ${ctx.avgPace}%):
Habits: ${ctx.habitStats.map((h) => `${h.name}: ${h.pacePct}% (${h.elapsedDone} done, ${h.elapsedMissed} missed, best streak ${h.bestStreak}d)`).join('; ')}.
Pending tasks today: ${ctx.pendingTodayTasks.map((t) => t.title).join(', ') || 'None'}.
User question: "${question || 'Give me a short weekly review and 2 concrete tips for today.'}"
Reply in 3-4 short, actionable bullet points.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey.trim()
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status})`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Empty AI response');
  return text;
}
