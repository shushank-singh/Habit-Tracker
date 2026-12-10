import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

const EASE_APPLE = [0.22, 1, 0.36, 1];

/**
 * Smooth fade + slide-up reveal (transform + opacity only).
 * Automatically falls back to a simple fade when prefers-reduced-motion is enabled.
 */
export function Reveal({
  children,
  delay = 0,
  duration = 0.48,
  y = 14,
  className = '',
  style,
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EASE_APPLE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

/**
 * Gentle floating loop (y: ±6px, 6s ease-in-out) for hero headlines/keywords.
 * Disabled automatically under prefers-reduced-motion.
 */
export function FloatingText({
  children,
  amplitude = 6,
  duration = 6,
  className = '',
  style,
  as: Tag = 'span',
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <Tag className={className} style={style}>
        {children}
      </Tag>
    );
  }

  const MotionTag = motion[Tag] || motion.span;
  return (
    <MotionTag
      animate={{ y: [0, -amplitude, 0] }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={className}
      style={{ display: 'inline-block', willChange: 'transform', ...style }}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Animated gradient text (CSS background-position animation).
 */
export function GradientText({ children, className = '', style }) {
  return (
    <span className={`ds-gradient-text ${className}`} style={style}>
      {children}
    </span>
  );
}

/**
 * Staggered container + child item for hero & card lists.
 */
export function Stagger({
  children,
  staggerDelay = 0.06,
  delayChildren = 0.04,
  className = '',
  style,
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduced ? 0 : staggerDelay,
            delayChildren: reduced ? 0 : delayChildren,
          },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, y = 12, className = '', style }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 0 } : { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, ease: EASE_APPLE },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

/**
 * Spring-based hover/tap micro-interaction wrapper (transform only, no layout shift).
 */
export function MotionCard({ children, className = '', style, onClick }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -2, scale: 1.005 }}
      whileTap={reduced ? undefined : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      className={className}
      style={style}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}

/**
 * Designed empty state with icon, calm copy, and optional primary action.
 */
export function EmptyState({
  icon: Icon,
  title,
  copy,
  actionLabel,
  onAction,
  accentColor = 'var(--accent)',
}) {
  return (
    <div className="ds-empty-state">
      {Icon && (
        <span
          className="ds-empty-icon"
          style={{ backgroundColor: `${accentColor}16`, color: accentColor }}
        >
          <Icon className="w-5 h-5" />
        </span>
      )}
      {title && <div className="ds-empty-title">{title}</div>}
      {copy && <p className="ds-empty-copy">{copy}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="ds-empty-btn"
          style={{ borderColor: `${accentColor}55`, color: accentColor }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Calm skeleton loader lines for async AI / sync states.
 */
export function SkeletonLoader({ lines = 3 }) {
  return (
    <div className="ds-skeleton-wrap" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="ds-skeleton-line"
          style={{ width: i === lines - 1 ? '68%' : i === 0 ? '92%' : '100%' }}
        />
      ))}
    </div>
  );
}

/**
 * Feature-checked mobile haptic feedback (10ms) respecting user setting.
 */
export function triggerHaptic(enabled = true) {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  } catch {
    // ignore unsupported browsers
  }
}
