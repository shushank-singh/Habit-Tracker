import React from 'react';
import {
  ArrowRight,
  CircleDot,
  Flame,
  ListChecks,
  BookOpen,
  WifiOff,
  Download,
} from 'lucide-react';
import { Reveal, Stagger, StaggerItem, MotionCard } from './MotionPrimitives';

const FEATURES = [
  {
    icon: CircleDot,
    title: '270° Habit Wheel',
    desc: 'See your entire month of up to 10 daily habits in one calm, circular sheet.',
  },
  {
    icon: Flame,
    title: 'Daily Check-ins & Streaks',
    desc: 'Mark habits done each day and build momentum without breaking your chain.',
  },
  {
    icon: ListChecks,
    title: 'Weekly & Monthly Goals',
    desc: 'Track bigger milestones right beside your daily wheel in a 5-week grid.',
  },
  {
    icon: BookOpen,
    title: 'Daily Mood & Notes',
    desc: 'Log how each day felt in the center medallion and jot down short reflections.',
  },
  {
    icon: WifiOff,
    title: 'Works Offline',
    desc: 'Everything saves locally in your browser so you can track anytime without internet.',
  },
  {
    icon: Download,
    title: 'Export PNG / SVG / PDF',
    desc: 'Print your A4 sheet or save crisp 300 DPI images and vector files anytime.',
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Add your habits',
    desc: 'Click any coloured bar on the left of the sheet to type the habits you want to build.',
  },
  {
    num: '2',
    title: 'Tap a day to mark it done',
    desc: 'Click today’s slice on the wheel to place a ✓ checkmark when you finish a habit.',
  },
  {
    num: '3',
    title: 'Review your streak and progress',
    desc: 'Watch your wheel fill up over the month and turn on optional tools whenever you need them.',
  },
];

const TIPS = [
  'Click any habit name on the left bars, Weekly rows, or Monthly list to edit it directly.',
  'Click a cell on the circular wheel to mark it.',
  'In Advanced mode, right-click any cell to place a ❄️ Freeze Shield for rest days.',
  'Use the top toolbar to switch between Simple and Advanced modes, enable extra tools, or download your sheet.',
];

export default function DashboardPage({ onOpenSheet }) {
  return (
    <div className="home-guide-root">
      {/* Minimal Sticky Top Bar */}
      <header className="home-topbar">
        <div className="home-topbar-inner">
          <div className="home-brand">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 2 A10 10 0 1 1 2 12"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M12 5.8 A6.2 6.2 0 1 1 5.8 12"
                fill="none"
                stroke="#cbb879"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
            <span className="home-brand-name font-serif italic">Habit Tracker</span>
          </div>

          <button
            type="button"
            onClick={onOpenSheet}
            className="home-primary-btn"
          >
            <span>Open Tracker</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="home-guide-main">
        {/* a) Hero */}
        <Stagger className="home-hero">
          <StaggerItem>
            <h1 className="home-hero-title font-serif">
              A calm, visual wheel for your daily habits.
            </h1>
          </StaggerItem>
          <StaggerItem>
            <p className="home-hero-sub">
              Start simple with one printable-style circular sheet, and turn on extra tools only when you want them.
            </p>
          </StaggerItem>
          <StaggerItem>
            <button
              type="button"
              onClick={onOpenSheet}
              className="home-primary-btn home-hero-cta"
            >
              <span>Open Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </StaggerItem>
        </Stagger>

        {/* b) What you can do */}
        <section className="home-section">
          <h2 className="home-section-title font-serif">What you can do</h2>
          <Stagger staggerDelay={0.05} className="home-feature-grid">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <StaggerItem key={f.title}>
                  <MotionCard className="home-feature-card">
                    <span className="home-feature-icon">
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="home-feature-name">{f.title}</h3>
                    <p className="home-feature-desc">{f.desc}</p>
                  </MotionCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>

        {/* c) How you manage your day */}
        <section className="home-section">
          <h2 className="home-section-title font-serif">How you manage your day</h2>
          <div className="home-steps-grid">
            {STEPS.map((s) => (
              <Reveal key={s.num} y={10} className="home-step-card">
                <span className="home-step-num">{s.num}</span>
                <h3 className="home-feature-name">{s.title}</h3>
                <p className="home-feature-desc">{s.desc}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* d) How to use the tracker */}
        <section className="home-section">
          <h2 className="home-section-title font-serif">How to use the tracker</h2>
          <div className="home-guide-card">
            <div className="home-legend-row">
              <div className="home-legend-item">
                <span className="home-legend-mark is-done">✓</span>
                <div>
                  <strong>Done</strong>
                  <span>Completed for the day</span>
                </div>
              </div>
              <div className="home-legend-item">
                <span className="home-legend-mark is-missed">✕</span>
                <div>
                  <strong>Missed</strong>
                  <span>Skipped (Advanced mode)</span>
                </div>
              </div>
              <div className="home-legend-item">
                <span className="home-legend-mark is-freeze">❄️</span>
                <div>
                  <strong>Freeze</strong>
                  <span>Rest day shield — keeps streak safe</span>
                </div>
              </div>
            </div>

            <ul className="home-tips-list">
              {TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* e) Footer */}
        <footer className="home-footer">
          <p className="home-footer-copy">
            Ready to build your rhythm? Your habits stay saved privately on your device.
          </p>
          <button
            type="button"
            onClick={onOpenSheet}
            className="home-primary-btn"
          >
            <span>Open Tracker</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      </main>
    </div>
  );
}
