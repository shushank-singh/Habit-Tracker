import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Share2,
  Eye,
  EyeOff,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { STATUS_COLORS, getCheckStatus } from '../utils/habitStatus';
import {
  MOOD_OPTIONS,
  getDeskTheme,
  getPalette,
  getFontSpec,
  getDisplayInkColor,
} from '../utils/themes';
import {
  computeHabitStreakStats,
  evaluateMilestoneBadges,
} from '../utils/gamification';
import { exportStoryToPNG } from '../utils/export';

const STORY_W = 540;
const STORY_H = 960;
const CX = 270;
const CY = 442;
const R_IN = 56;
const TRACK_H = 12.2;
const NUM_TRACKS = 10;
const R_OUT = R_IN + NUM_TRACKS * TRACK_H; // 178
const RING_H = 18;
const R_HEADER = R_OUT + RING_H; // 196

const DISPLAY_SERIF_FONT =
  "'Cormorant Garamond', 'Playfair Display', Georgia, serif";

function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const rad = (angleInDegrees * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(rad),
    y: centerY + radius * Math.sin(rad),
  };
}

function describeSector(x, y, innerR, outerR, startAngle, endAngle) {
  const startOuter = polarToCartesian(x, y, outerR, startAngle);
  const endOuter = polarToCartesian(x, y, outerR, endAngle);
  const startInner = polarToCartesian(x, y, innerR, startAngle);
  const endInner = polarToCartesian(x, y, innerR, endAngle);
  const arcSweep = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerR} ${outerR} 0 ${arcSweep} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${endInner.x} ${endInner.y}`,
    `A ${innerR} ${innerR} 0 ${arcSweep} 0 ${startInner.x} ${startInner.y}`,
    'Z',
  ].join(' ');
}

function getRecapRank(rate, totalDone) {
  if (totalDone === 0) return 'Fresh Start';
  if (rate >= 85) return 'Top Scholar';
  if (rate >= 65) return 'Honor Momentum';
  if (rate >= 40) return 'Steady Builder';
  return 'Warming Up';
}

export default function MonthlyRecapModal({
  isOpen,
  onClose,
  state,
  inkColor = '#1d3557',
  fontStyle = 'handwriting',
  deskTheme = 'light',
  colorPalette = 'classic',
  onNotify,
}) {
  const [showHabitNames, setShowHabitNames] = useState(true);
  const [showBadges, setShowBadges] = useState(true);
  const [tagline, setTagline] = useState('Small daily steps, extraordinary results.');
  const [isExporting, setIsExporting] = useState(false);
  const storySvgRef = useRef(null);

  if (!isOpen) return null;

  const totalDays = state?.monthType || 31;
  const degPerDay = 360 / totalDays;

  const activeDesk = getDeskTheme(deskTheme);
  const activePalette = getPalette(colorPalette);
  const numberBoxColors = activePalette.numberBoxColors;
  const trackColors = activePalette.trackColors;
  const paletteTheme = activePalette.themeColors;
  const fontSpec = getFontSpec(fontStyle);
  const displayInk = getDisplayInkColor(inkColor, deskTheme, 'paper');
  const isDark = deskTheme === 'dark';

  // Card surface colors inside the story
  const cardBg = isDark ? '#232936' : deskTheme === 'sepia' ? '#f4ebd9' : '#f7f5ef';
  const cardBorder = isDark ? '#364154' : deskTheme === 'sepia' ? '#dfd0b4' : '#e5e0d5';
  const subtleInk = isDark ? '#94a3b8' : deskTheme === 'sepia' ? '#786250' : '#78716c';
  const mainInk = activeDesk.inkDefault;

  // Compute habit stats
  const habitStats = (state?.dailyHabits || [])
    .map((h, idx) => {
      if (!h.name?.trim()) return null;
      const streak = computeHabitStreakStats(idx, state?.checks, totalDays);
      const percent = Math.round((streak.completedDays / totalDays) * 100);
      return {
        idx,
        num: h.num || `${idx + 1}`,
        name: h.name.trim(),
        color: numberBoxColors[idx],
        percent,
        ...streak,
      };
    })
    .filter(Boolean);

  const activeCount = habitStats.length;
  const totalPossible = activeCount * totalDays;
  const totalDone = habitStats.reduce((sum, h) => sum + h.completedDays, 0);
  const overallRate = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;
  const topBestStreak = habitStats.reduce((m, h) => Math.max(m, h.bestStreak), 0);

  let perfectDays = 0;
  if (activeCount > 0) {
    for (let d = 1; d <= totalDays; d++) {
      if (habitStats.every((h) => getCheckStatus(state?.checks?.[`${h.idx}-${d}`]) === 'done')) {
        perfectDays++;
      }
    }
  }

  // Dominant mood
  const moodFreq = {};
  Object.entries(state?.moods || {}).forEach(([dayKey, moodId]) => {
    if (Number(dayKey) <= totalDays && moodId) {
      moodFreq[moodId] = (moodFreq[moodId] || 0) + 1;
    }
  });
  let topMoodId = null;
  let maxMoodCnt = 0;
  Object.entries(moodFreq).forEach(([id, cnt]) => {
    if (cnt > maxMoodCnt) {
      maxMoodCnt = cnt;
      topMoodId = id;
    }
  });
  const topMood = MOOD_OPTIONS.find((m) => m.id === topMoodId) || null;

  const unlockedBadges = evaluateMilestoneBadges(state).filter((b) => b.unlocked);
  const rankLabel = getRecapRank(overallRate, totalDone);
  const fileSlug = `${(state?.month || 'monthly').trim().toLowerCase()}-${state?.year || ''}`
    .replace(/\s+/g, '-')
    .replace(/-+$/, '');

  const handleDownloadStory = async () => {
    if (!storySvgRef.current || isExporting) return;
    setIsExporting(true);
    const status = await exportStoryToPNG(storySvgRef.current, {
      filename: `${fileSlug}-recap-story-9x16.png`,
      bgColor: activeDesk.paperBg,
      width: 1080,
      height: 1920,
      share: false,
    });
    setIsExporting(false);
    if (status === 'downloaded') {
      onNotify?.({ text: 'Downloaded 9:16 Monthly Recap Story (1080 × 1920 PNG)' });
    }
  };

  const handleShareStory = async () => {
    if (!storySvgRef.current || isExporting) return;
    setIsExporting(true);
    const status = await exportStoryToPNG(storySvgRef.current, {
      filename: `${fileSlug}-recap-story-9x16.png`,
      bgColor: activeDesk.paperBg,
      width: 1080,
      height: 1920,
      share: true,
      shareTitle: `${state?.month || 'Monthly'} ${state?.year || ''} Habit Recap (${overallRate}%)`,
    });
    setIsExporting(false);
    if (status === 'shared') {
      onNotify?.({ text: 'Shared 9:16 Monthly Recap Story!' });
    } else if (status === 'downloaded') {
      onNotify?.({ text: 'Saved 9:16 Story PNG (1080 × 1920) — ready to post!' });
    }
  };

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal story-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Monthly Recap Story Card"
      >
        {/* Header */}
        <div className="archive-header">
          <div className="flex items-center gap-2">
            <span
              className="stats-header-icon"
              style={{ backgroundColor: `${paletteTheme.tealBanner}1c` }}
            >
              <Sparkles className="w-4 h-4" style={{ color: paletteTheme.tealBanner }} />
            </span>
            <div>
              <h2 className="archive-title font-serif italic">
                Monthly Recap Story (9:16)
              </h2>
              <p className="archive-subtitle">
                1080 × 1920 PNG ready for Instagram & WhatsApp Stories
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="stats-close-btn"
            aria-label="Close Recap Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Live 9:16 Story Preview + Quick Options */}
        <div className="story-body">
          <div className="story-preview-stage">
            <div className="story-phone-frame">
              <svg
                ref={storySvgRef}
                viewBox={`0 0 ${STORY_W} ${STORY_H}`}
                xmlns="http://www.w3.org/2000/svg"
                className="story-svg-preview"
                style={{
                  shapeRendering: 'geometricPrecision',
                  textRendering: 'geometricPrecision',
                }}
              >
                <defs>
                  <pattern
                    id="story-dot-grid"
                    width="18"
                    height="18"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="0.9"
                      fill={isDark ? '#2a3345' : deskTheme === 'sepia' ? '#d8c7ab' : '#ddd7ca'}
                    />
                  </pattern>
                  {habitStats.slice(0, 10).map((h, idx) => (
                    <clipPath key={`sclip-${h.idx}`} id={`story-hab-clip-${idx}`}>
                      <rect x="0" y="-12" width="168" height="24" />
                    </clipPath>
                  ))}
                </defs>

                {/* 1. Background & Subtle Dot Texture */}
                <rect x="0" y="0" width={STORY_W} height={STORY_H} fill={activeDesk.paperBg} />
                <rect x="0" y="0" width={STORY_W} height={STORY_H} fill="url(#story-dot-grid)" opacity="0.7" />

                {/* Top Stationery Diagonal Ribbon */}
                <polygon points="0,0 315,0 285,16 0,16" fill={paletteTheme.goldBanner} />
                <polygon points="321,0 540,0 540,16 291,16" fill={paletteTheme.tealBanner} />

                {/* Soft Aura behind Wheel */}
                <circle
                  cx={CX}
                  cy={CY}
                  r={215}
                  fill={paletteTheme.goldBanner}
                  opacity={isDark ? '0.07' : '0.12'}
                />

                {/* 2. Header Block */}
                <rect
                  x="28"
                  y="38"
                  width="154"
                  height="22"
                  rx="11"
                  fill={cardBg}
                  stroke={cardBorder}
                  strokeWidth="1"
                />
                <text
                  x="105"
                  y="52.5"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  fontFamily="'Inter', sans-serif"
                  fill={paletteTheme.tealBanner}
                >
                  {`MONTHLY RECAP · ${totalDays}D`}
                </text>

                <text
                  x="28"
                  y="108"
                  fontSize="44"
                  fontWeight="700"
                  fontStyle="italic"
                  fontFamily={DISPLAY_SERIF_FONT}
                  fill={mainInk}
                >
                  {`${state?.month || 'Monthly'} ${state?.year || ''}`.trim()}
                </text>

                {/* Tagline */}
                <text
                  x="30"
                  y="134"
                  fontSize={fontStyle === 'handwriting' ? '19' : '13'}
                  fontWeight={fontStyle === 'handwriting' ? '600' : '500'}
                  fontFamily={fontSpec.family}
                  fill={displayInk}
                >
                  {tagline.slice(0, 48)}
                </text>

                {/* Right Big Completion % Pill */}
                <rect
                  x="398"
                  y="38"
                  width="114"
                  height="98"
                  rx="18"
                  fill={cardBg}
                  stroke={paletteTheme.tealBanner}
                  strokeWidth="1.6"
                />
                <text
                  x="455"
                  y="79"
                  textAnchor="middle"
                  fontSize="34"
                  fontWeight="800"
                  fontFamily="'Inter', sans-serif"
                  fill={paletteTheme.tealBanner}
                >
                  {`${overallRate}%`}
                </text>
                <text
                  x="455"
                  y="98"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  fontFamily="'Inter', sans-serif"
                  fill={subtleInk}
                >
                  COMPLETION
                </text>
                <rect
                  x="410"
                  y="107"
                  width="90"
                  height="19"
                  rx="9.5"
                  fill={paletteTheme.goldBanner}
                />
                <text
                  x="455"
                  y="119.5"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="'Inter', sans-serif"
                  fill={paletteTheme.bannerInk}
                >
                  {rankLabel}
                </text>

                {/* 3. 4 KPI Mini Cards */}
                {[
                  { val: `${totalDone}/${totalPossible || 0}`, lbl: 'CHECKS' },
                  { val: `${topBestStreak}d`, lbl: 'BEST STREAK' },
                  { val: `${perfectDays}`, lbl: 'PERFECT DAYS' },
                  { val: topMood ? topMood.emoji : '✨', lbl: topMood ? topMood.label.toUpperCase() : 'NO MOODS' },
                ].map((kpi, idx) => {
                  const kx = 28 + idx * 123;
                  return (
                    <g key={`skpi-${kpi.lbl}`}>
                      <rect
                        x={kx}
                        y="156"
                        width="115"
                        height="54"
                        rx="12"
                        fill={cardBg}
                        stroke={cardBorder}
                        strokeWidth="1"
                      />
                      <text
                        x={kx + 57.5}
                        y="181"
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="800"
                        fontFamily="'Inter', sans-serif"
                        fill={mainInk}
                      >
                        {kpi.val}
                      </text>
                      <text
                        x={kx + 57.5}
                        y="198"
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="700"
                        letterSpacing="0.07em"
                        fontFamily="'Inter', sans-serif"
                        fill={subtleInk}
                      >
                        {kpi.lbl}
                      </text>
                    </g>
                  );
                })}

                {/* 4. Signature Circular Habit Wheel */}
                <g id="story-habit-wheel">
                  {/* Outer Day Ring */}
                  {Array.from({ length: totalDays }, (_, dIdx) => {
                    const dayNum = dIdx + 1;
                    const startAngle = -90 + dIdx * degPerDay;
                    const endAngle = -90 + (dIdx + 1) * degPerDay;
                    const midAngle = (startAngle + endAngle) / 2;
                    const rMid = (R_OUT + R_HEADER) / 2;
                    const pos = polarToCartesian(CX, CY, rMid, midAngle);
                    const pathD = describeSector(CX, CY, R_OUT, R_HEADER, startAngle, endAngle);
                    const clockAngle = midAngle + 90;
                    const rot = clockAngle > 110 && clockAngle < 250 ? clockAngle - 180 : clockAngle;

                    return (
                      <g key={`story-hdr-${dayNum}`}>
                        <path
                          d={pathD}
                          fill={paletteTheme.wheelRing}
                          stroke={activeDesk.gridStroke}
                          strokeWidth="0.65"
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="9"
                          fontWeight="700"
                          fontFamily="'Inter', sans-serif"
                          fill={paletteTheme.bannerInk}
                          transform={`rotate(${rot}, ${pos.x}, ${pos.y})`}
                        >
                          {dayNum}
                        </text>
                      </g>
                    );
                  })}

                  {/* 10 Concentric Habit Tracks */}
                  {Array.from({ length: totalDays }, (_, dIdx) => {
                    const dayNum = dIdx + 1;
                    const startAngle = -90 + dIdx * degPerDay;
                    const endAngle = -90 + (dIdx + 1) * degPerDay;
                    const midAngle = (startAngle + endAngle) / 2;
                    const clockAngle = midAngle + 90;
                    const rot = clockAngle > 110 && clockAngle < 250 ? clockAngle - 180 : clockAngle;

                    return (
                      <g key={`story-col-${dayNum}`}>
                        {trackColors.map((color, hIdx) => {
                          const innerR = R_IN + (NUM_TRACKS - 1 - hIdx) * TRACK_H;
                          const outerR = innerR + TRACK_H;
                          const rMid = (innerR + outerR) / 2;
                          const pos = polarToCartesian(CX, CY, rMid, midAngle);
                          const pathD = describeSector(CX, CY, innerR, outerR, startAngle, endAngle);
                          const cellStatus = getCheckStatus(state?.checks?.[`${hIdx}-${dayNum}`]);

                          return (
                            <g key={`scell-${hIdx}-${dayNum}`}>
                              <path
                                d={pathD}
                                fill={color}
                                stroke={activeDesk.gridStroke}
                                strokeWidth="0.55"
                              />
                              {cellStatus === 'done' && (
                                <path
                                  d="M -2.7 -0.3 L -0.7 2.2 L 3.1 -2.8"
                                  fill="none"
                                  stroke={STATUS_COLORS.done}
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  transform={`translate(${pos.x}, ${pos.y}) rotate(${rot})`}
                                />
                              )}
                              {cellStatus === 'missed' && (
                                <path
                                  d="M -2.3 -2.3 L 2.3 2.3 M 2.3 -2.3 L -2.3 2.3"
                                  fill="none"
                                  stroke={STATUS_COLORS.missed}
                                  strokeWidth="1.7"
                                  strokeLinecap="round"
                                  transform={`translate(${pos.x}, ${pos.y}) rotate(${rot})`}
                                />
                              )}
                              {cellStatus === 'freeze' && (
                                <path
                                  d="M 0 -3 L 0 3 M -2.6 -1.5 L 2.6 1.5 M 2.6 -1.5 L -2.6 1.5"
                                  fill="none"
                                  stroke={STATUS_COLORS.freeze}
                                  strokeWidth="1.4"
                                  strokeLinecap="round"
                                  transform={`translate(${pos.x}, ${pos.y}) rotate(${rot})`}
                                />
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Mood Dots Ring inside R_IN */}
                  {Array.from({ length: totalDays }, (_, dIdx) => {
                    const dayNum = dIdx + 1;
                    const midAngle = -90 + (dIdx + 0.5) * degPerDay;
                    const dotPos = polarToCartesian(CX, CY, R_IN - 8, midAngle);
                    const moodObj = MOOD_OPTIONS.find((m) => m.id === state?.moods?.[dayNum]);
                    return (
                      <circle
                        key={`smood-${dayNum}`}
                        cx={dotPos.x}
                        cy={dotPos.y}
                        r={moodObj ? 2.8 : 1.7}
                        fill={moodObj ? moodObj.color : activeDesk.medallionRing}
                        fillOpacity={moodObj ? 1 : 0.45}
                      />
                    );
                  })}

                  {/* Wheel Center Medallion */}
                  <circle
                    cx={CX}
                    cy={CY}
                    r={40}
                    fill={activeDesk.medallionBg}
                    stroke={paletteTheme.tealBanner}
                    strokeWidth="1.5"
                  />
                  <text
                    x={CX}
                    y={CY - 12}
                    textAnchor="middle"
                    fontSize="17"
                    dominantBaseline="central"
                  >
                    {topMood ? topMood.emoji : '✨'}
                  </text>
                  <text
                    x={CX}
                    y={CY + 8}
                    textAnchor="middle"
                    fontSize="20"
                    fontWeight="700"
                    fontFamily={DISPLAY_SERIF_FONT}
                    fill={mainInk}
                  >
                    {`${overallRate}%`}
                  </text>
                  <text
                    x={CX}
                    y={CY + 21}
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="700"
                    letterSpacing="0.12em"
                    fontFamily="'Inter', sans-serif"
                    fill={subtleInk}
                  >
                    CONSISTENCY
                  </text>
                </g>

                {/* 5. Top Habits 2-Column Legend */}
                <text
                  x="28"
                  y="666"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  fontFamily="'Inter', sans-serif"
                  fill={subtleInk}
                >
                  {`DAILY HABITS BREAKDOWN (${activeCount})`}
                </text>

                {habitStats.slice(0, 10).map((h, i) => {
                  const col = i < 5 ? 0 : 1;
                  const row = i % 5;
                  const hx = 28 + col * 246;
                  const hy = 678 + row * 31;
                  const labelText = showHabitNames ? h.name : `Habit #${h.num}`;
                  return (
                    <g key={`shab-${h.idx}`}>
                      <rect
                        x={hx}
                        y={hy}
                        width="238"
                        height="25"
                        rx="7"
                        fill={cardBg}
                        stroke={cardBorder}
                        strokeWidth="0.9"
                      />
                      <rect
                        x={hx + 4}
                        y={hy + 4}
                        width="17"
                        height="17"
                        rx="4.5"
                        fill={h.color}
                      />
                      <text
                        x={hx + 12.5}
                        y={hy + 13}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="'Inter', sans-serif"
                        fill="#1c1917"
                      >
                        {h.num}
                      </text>
                      <g transform={`translate(${hx + 27}, ${hy + 12.5})`} clipPath={`url(#story-hab-clip-${i})`}>
                        <text
                          x="0"
                          y="0"
                          dominantBaseline="central"
                          fontSize={fontStyle === 'handwriting' ? '14.5' : '10.5'}
                          fontWeight="600"
                          fontFamily={fontSpec.family}
                          fill={displayInk}
                        >
                          {labelText}
                        </text>
                      </g>
                      <text
                        x={hx + 231}
                        y={hy + 13}
                        textAnchor="end"
                        dominantBaseline="central"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="'Inter', sans-serif"
                        fill={paletteTheme.tealBanner}
                      >
                        {`${h.percent}%`}
                      </text>
                    </g>
                  );
                })}

                {/* 6. Unlocked Badges & Footer */}
                {showBadges && (
                  <g>
                    <rect
                      x="28"
                      y="846"
                      width="484"
                      height="52"
                      rx="12"
                      fill={cardBg}
                      stroke={cardBorder}
                      strokeWidth="1"
                    />
                    <text
                      x="44"
                      y="867"
                      fontSize="9.5"
                      fontWeight="700"
                      letterSpacing="0.06em"
                      fontFamily="'Inter', sans-serif"
                      fill={subtleInk}
                    >
                      {`MILESTONE BADGES (${unlockedBadges.length}/8)`}
                    </text>
                    <text
                      x="44"
                      y="886"
                      fontSize="14"
                      fontFamily="'Inter', sans-serif"
                      fill={mainInk}
                    >
                      {unlockedBadges.length > 0
                        ? unlockedBadges.map((b) => `${b.icon} ${b.title}`).slice(0, 3).join('  ·  ') +
                          (unlockedBadges.length > 3 ? `  +${unlockedBadges.length - 3} more` : '')
                        : 'Log habits to unlock your first milestone badge!'}
                    </text>
                  </g>
                )}

                <text
                  x="270"
                  y="930"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  letterSpacing="0.08em"
                  fontFamily="'Inter', sans-serif"
                  fill={subtleInk}
                >
                  {`HABIT TRACKER STUDIO · ${activePalette.name.toUpperCase()}`}
                </text>
                <rect x="0" y="952" width="540" height="8" fill={paletteTheme.tealBanner} />
              </svg>
            </div>
          </div>

          {/* Controls Sidebar / Footer */}
          <div className="story-controls-panel">
            <div className="story-control-group">
              <label className="vibes-label" htmlFor="story-tagline-input">
                Story Caption
              </label>
              <input
                id="story-tagline-input"
                type="text"
                maxLength={48}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="story-tagline-input"
                placeholder="Write a monthly reflection line..."
              />
            </div>

            <div className="story-toggles-row">
              <button
                type="button"
                onClick={() => setShowHabitNames((v) => !v)}
                className={`mob-theme-chip ${showHabitNames ? 'is-selected' : ''}`}
              >
                {showHabitNames ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showHabitNames ? 'Habit Names Visible' : 'Habit Names Hidden'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBadges((v) => !v)}
                className={`mob-theme-chip ${showBadges ? 'is-selected' : ''}`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{showBadges ? 'Badges Shown' : 'Badges Hidden'}</span>
              </button>
            </div>

            <div className="story-actions-row">
              <button
                type="button"
                onClick={handleDownloadStory}
                disabled={isExporting}
                className="archive-create-btn story-action-primary"
                style={{ backgroundColor: paletteTheme.tealBanner }}
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? 'Generating...' : 'Download Story PNG (1080×1920)'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareStory}
                disabled={isExporting}
                className="archive-backup-btn"
              >
                <Share2 className="w-4 h-4" style={{ color: paletteTheme.tealBanner }} />
                <span>Share Story</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
