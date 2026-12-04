import React, { useState, useEffect, useRef } from 'react';
import HabitTrackerSheet, {
  SAMPLE_INITIAL_STATE,
} from './components/HabitTrackerSheet';
import MobileTrackerView from './components/MobileTrackerView';
import Toolbar from './components/Toolbar';
import StatsDrawer from './components/StatsDrawer';
import { ZoomIn, ZoomOut, Maximize2, CheckCircle2, RotateCcw } from 'lucide-react';
import { STORAGE_KEY, PREFS_KEY, loadSavedHabitState } from './utils/habitStatus';

export default function App() {
  const [state, setState] = useState(() => loadSavedHabitState(SAMPLE_INITIAL_STATE));

  const [prefs, setPrefs] = useState(() => {
    const defaults = {
      inkColor: '#1d3557',
      fontStyle: 'handwriting',
      soundEnabled: true,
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
  const [mobileView, setMobileView] = useState('checkin'); // 'checkin' | 'sheet'
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [toast, setToast] = useState(null);

  const svgRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.warn('Failed to save prefs:', e);
    }
  }, [prefs]);

  useEffect(() => {
    document.body.dataset.deskTheme = prefs.deskTheme || 'light';
  }, [prefs.deskTheme]);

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
  const setDeskTheme = (deskTheme) => setPrefs((p) => ({ ...p, deskTheme }));
  const setColorPalette = (colorPalette) => setPrefs((p) => ({ ...p, colorPalette }));

  const handleZoom = (delta) => {
    setZoomLevel((prev) => Math.min(Math.max(Number((prev + delta).toFixed(2)), 0.6), 2.4));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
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
        onOpenStats={() => setIsStatsOpen(true)}
        onNotify={showToast}
        svgRef={svgRef}
        mobileView={mobileView}
        setMobileView={setMobileView}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      {/* Main Desk Workspace */}
      <main className="app-main">
        {/* Mobile-First Daily Check-In View (< 768px when mobileView === 'checkin') */}
        {mobileView === 'checkin' && (
          <div className="no-print mob-only-view">
            <MobileTrackerView
              state={state}
              setState={setState}
              inkColor={prefs.inkColor}
              fontStyle={prefs.fontStyle}
              soundEnabled={prefs.soundEnabled}
              deskTheme={prefs.deskTheme || 'light'}
              colorPalette={prefs.colorPalette || 'classic'}
              onOpenControls={() => setIsMobileMenuOpen(true)}
            />
          </div>
        )}

        {/* Full A4 Landscape Sheet (Always visible on >= 768px & Print; toggled on < 768px) */}
        <div
          className={`sheet-viewport-wrapper ${
            mobileView === 'checkin' ? 'is-mobile-hidden' : ''
          }`}
        >
          <div
            className="paper-page"
            style={{
              width: `calc(min(1160px, 95vw) * ${zoomLevel})`,
            }}
          >
            <HabitTrackerSheet
              state={state}
              setState={setState}
              inkColor={prefs.inkColor}
              fontStyle={prefs.fontStyle}
              soundEnabled={prefs.soundEnabled}
              deskTheme={prefs.deskTheme || 'light'}
              colorPalette={prefs.colorPalette || 'classic'}
              svgRef={svgRef}
              onCellHover={setHoveredCell}
              onNotify={showToast}
            />
          </div>
        </div>

        {/* Bottom-Left Live Cell Readout / Subtle Hint (Desktop >= 768px) */}
        <div className="no-print floating-status-pill">
          {hoveredCell ? (
            <>
              <span
                className="status-dot"
                style={{ backgroundColor: hoveredCell.color }}
              />
              <span className="status-text">
                <strong>Day {hoveredCell.day}</strong> · {hoveredCell.habitName}
                {hoveredCell.status === 'done' && (
                  <span style={{ color: '#054a29', fontWeight: 700 }}> · Completed ✓</span>
                )}
                {hoveredCell.status === 'missed' && (
                  <span style={{ color: '#b91c1c', fontWeight: 700 }}> · Not completed ✕</span>
                )}
              </span>
            </>
          ) : (
            <span className="status-text-muted">
              Click any wheel cell or line to edit · Auto-saved locally
            </span>
          )}
        </div>

        {/* Bottom-Right Frosted Zoom Dock (Hidden on Mobile Check-In tab) */}
        <div
          className={`no-print floating-zoom-dock ${
            mobileView === 'checkin' ? 'is-mobile-hidden-dock' : ''
          }`}
        >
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
      </main>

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
      <StatsDrawer
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        state={state}
        deskTheme={prefs.deskTheme || 'light'}
        colorPalette={prefs.colorPalette || 'classic'}
      />
    </div>
  );
}
