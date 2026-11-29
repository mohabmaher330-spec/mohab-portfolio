import { useCallback, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { DetailOverlay } from './components/DetailOverlay';
import { EditorialSection } from './components/EditorialSection';
import { SpinningCross } from './components/SpinningCross';
import { WebGLGallery, type WebGLGalleryHandle } from './components/WebGLGallery';
import {
  DEFAULT_PALETTE,
  PALETTES,
  PORTFOLIO_ITEMS,
  TIKTOK_URL,
  WHATSAPP_URL,
  type PaletteKey,
  type PortfolioItem,
} from './portfolio/data';
import { sfx } from './portfolio/sfx';

export default function App() {
  const [gridMode, setGridMode] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [palette, setPalette] = useState<PaletteKey>(DEFAULT_PALETTE);
  const [soundOn, setSoundOn] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  const galleryRef = useRef<WebGLGalleryHandle | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const crossVideoRef = useRef<HTMLVideoElement | null>(null);
  const crossFallbackRef = useRef<HTMLDivElement | null>(null);

  const handleActiveChange = useCallback((nextIndex: number) => {
    setActiveIndex(nextIndex);
    sfx.playCenterChange();
  }, []);

  const handleCardSelect = useCallback((item: PortfolioItem) => {
    sfx.playOpen();
    setSelectedItem(item);
  }, []);

  const handleToggleGrid = () => {
    setGridMode((prev) => !prev);
  };

  const handleToggleSound = () => {
    const next = sfx.toggle();
    setSoundOn(next);
  };

  const handleCrossClick = () => {
    if (gridMode) return;
    sfx.playCross();
    const jumpChoices = [3, 4, 6];
    const jump = jumpChoices[Math.floor(Math.random() * jumpChoices.length)];
    galleryRef.current?.jumpAhead(jump);
  };

  const handleCloseOverlay = useCallback(() => {
    setSelectedItem(null);
  }, []);

  const handleCloseAbout = useCallback(() => {
    setAboutOpen(false);
  }, []);

  const scrollToCapabilities = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('capabilities')?.scrollIntoView({ behavior: 'smooth' });
  };

  const overlayActive = selectedItem !== null || aboutOpen;

  return (
    <main
      className="page-root"
      data-mode={gridMode ? 'grid' : 'strip'}
      data-active-index={activeIndex}
      data-palette={palette}
    >
      {/* Full-screen 100vh WebGL Curved Gallery Hero */}
      <section className="hero-stage" aria-label="Interactive AI Video Gallery">
        <WebGLGallery
          ref={galleryRef}
          gridMode={gridMode}
          palette={palette}
          overlayOpen={overlayActive}
          onActiveChange={handleActiveChange}
          onCardSelect={handleCardSelect}
          titleRef={titleRef}
          crossVideoRef={crossVideoRef}
          crossFallbackRef={crossFallbackRef}
        />

        {/* Top Navigation */}
        <nav aria-label="Primary navigation">
          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-fixed nav-tiktok ui-small ui-link"
          >
            TIKTOK ↗
          </a>

          <button
            type="button"
            onClick={handleToggleGrid}
            aria-pressed={gridMode}
            className="nav-fixed nav-listgrid ui-small ui-link"
          >
            LIST/GRID
          </button>

          <div className="nav-fixed nav-logo" aria-label="Mohab Maher emblem">
            <svg
              viewBox="0 0 40 46"
              fill="none"
              className="nav-logo-glyph"
              aria-hidden="true"
            >
              <line x1="20" y1="2" x2="20" y2="14" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="20" y1="28" x2="20" y2="35" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="11" y1="8" x2="29" y2="8" stroke="#e7e4ee" strokeWidth="1.6" />
              <circle cx="20" cy="21" r="7" stroke="#e7e4ee" strokeWidth="1.6" />
              <circle cx="20" cy="21" r="2.4" fill="#e7e4ee" />
              <line x1="5" y1="21" x2="10" y2="21" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="30" y1="21" x2="35" y2="21" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="20" y1="35" x2="13" y2="44" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="20" y1="35" x2="27" y2="44" stroke="#e7e4ee" strokeWidth="1.6" />
            </svg>
            <span className="nav-logo-text">MOHAB</span>
          </div>

          <a
            href="#capabilities"
            onClick={scrollToCapabilities}
            className="nav-fixed nav-capabilities ui-small ui-link"
          >
            CAPABILITIES
          </a>

          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            aria-haspopup="dialog"
            className="nav-fixed nav-about ui-small ui-link"
          >
            ABOUT
          </button>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-fixed nav-whatsapp ui-small ui-link"
          >
            WHATSAPP ↗
          </a>
        </nav>

        {/* Spinning cross jump trigger */}
        <SpinningCross
          hidden={gridMode}
          onClick={handleCrossClick}
          videoRef={crossVideoRef}
          fallbackRef={crossFallbackRef}
        />

        {/* Giant monospace scrambling title */}
        <div
          ref={titleRef}
          data-testid="active-card-title"
          className={`hero-title ${gridMode ? 'ui-faded' : ''}`}
          aria-live="polite"
        >
          {PORTFOLIO_ITEMS[0].code}
        </div>

        {/* Horizontal index rule + sliding 1x7px tick */}
        <div
          className={`index-rule ${gridMode ? 'ui-faded' : ''}`}
          aria-hidden="true"
          data-testid="index-rule"
        >
          <div
            className="index-rule-tick"
            style={{
              left: `${(activeIndex / Math.max(1, PORTFOLIO_ITEMS.length - 1)) * 100}%`,
            }}
          />
        </div>

        {/* Subtle Scroll-Down Indicator */}
        <a
          href="#capabilities"
          onClick={scrollToCapabilities}
          data-testid="scroll-capabilities-cue"
          className="hero-scroll-cue ui-small ui-link"
        >
          SCROLL FOR FULL CAPABILITIES ↓
        </a>

        {/* Hero Footer Controls & Credits */}
        <div className="hero-footer" aria-label="Gallery controls and credits">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
            className="foot-fixed foot-sfx ui-small ui-link"
          >
            <svg
              width="13"
              height="11"
              viewBox="0 0 16 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M1 5H4.2L8.2 1.8V12.2L4.2 9H1V5Z"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              {soundOn && (
                <>
                  <path
                    d="M10.8 4.6C11.6 5.4 11.6 8.6 10.8 9.4"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M13.2 2.8C14.8 4.4 14.8 9.6 13.2 11.2"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </>
              )}
            </svg>
            <span>SOUND</span>
          </button>

          <span className="foot-fixed foot-role ui-small">AI VIDEO DIRECTOR</span>

          <span className="foot-fixed foot-name ui-small">MOHAB MAHER</span>

          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="foot-fixed foot-handle ui-small ui-link"
          >
            @MO.MA7ER1
          </a>

          <div
            className="palette-list"
            role="group"
            aria-label="Background color palette"
          >
            {PALETTES.map((opt) => {
              const active = palette === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPalette(opt.key)}
                  aria-pressed={active}
                  className={`palette-btn ${active ? 'palette-btn--active' : ''}`}
                >
                  {active ? `▪ ${opt.key}` : opt.key}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Scrollable Google One / Modern Meta Editorial Capabilities Section */}
      <EditorialSection />

      {/* Card Detail Overlay */}
      <DetailOverlay item={selectedItem} onClose={handleCloseOverlay} />

      {/* About Modal */}
      <AboutModal open={aboutOpen} onClose={handleCloseAbout} />
    </main>
  );
}
