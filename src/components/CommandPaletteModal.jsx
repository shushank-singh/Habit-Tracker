import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Command, Keyboard, X } from 'lucide-react';
import { getPalette } from '../utils/themes';

const SHORTCUTS = [
  { keys: 'Ctrl / ⌘ + K', desc: 'Open Command Palette' },
  { keys: '?', desc: 'Toggle Keyboard Shortcuts Help' },
  { keys: 'Esc', desc: 'Close active modal or drawer' },
  { keys: 'Enter / Space', desc: 'Cycle focused habit wheel cell' },
  { keys: 'S', desc: 'Toggle Streak Shield ❄️ on focused wheel cell' },
];

export default function CommandPaletteModal({
  isOpen,
  mode = 'palette', // 'palette' | 'shortcuts'
  onClose,
  actions = [],
  colorPalette = 'classic',
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && mode === 'palette') {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen, mode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        (a.group || '').toLowerCase().includes(q)
    );
  }, [actions, query]);

  if (!isOpen) return null;

  const activePalette = getPalette(colorPalette);
  const accentColor = activePalette.themeColors.tealBanner;

  return (
    <div className="no-print archive-backdrop" onClick={onClose}>
      <div
        className="archive-modal cmd-palette-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'shortcuts' ? 'Keyboard Shortcuts' : 'Command Palette'}
      >
        {mode === 'shortcuts' ? (
          <>
            <div className="archive-header">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4" style={{ color: accentColor }} />
                <h2 className="archive-title font-serif italic">Keyboard Shortcuts</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="stats-close-btn"
                aria-label="Close Shortcuts"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="archive-body">
              <div className="flex flex-col gap-2">
                {SHORTCUTS.map((s) => (
                  <div key={s.keys} className="cmd-shortcut-row">
                    <span className="text-xs">{s.desc}</span>
                    <kbd className="cmd-kbd">{s.keys}</kbd>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="cmd-search-bar">
              <Search className="w-4 h-4 shrink-0 text-stone-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or route (e.g. Tracker, Tasks, Dark, Export)..."
                className="cmd-search-input"
              />
              <span className="cmd-kbd">
                <Command className="w-3 h-3 inline mr-0.5" />K
              </span>
            </div>
            <div className="cmd-list">
              {filtered.length === 0 ? (
                <p className="stats-empty" style={{ margin: '12px 0' }}>
                  No matching commands.
                </p>
              ) : (
                filtered.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      act.run();
                    }}
                    className="cmd-item-btn"
                  >
                    <span className="cmd-item-left">
                      <span aria-hidden="true">{act.icon}</span>
                      <span>{act.label}</span>
                    </span>
                    <span className="cmd-item-group">{act.group}</span>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
