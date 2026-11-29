import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getOverlayImageUrl,
  TIKTOK_URL,
  WHATSAPP_URL,
  type PortfolioItem,
} from '../portfolio/data';
import { getProceduralCardDataUrl } from '../portfolio/procedural';

interface DetailOverlayProps {
  item: PortfolioItem | null;
  onClose: () => void;
}

const GRID_COLS = 5;
const GRID_ROWS = 7;
const BLOCK_COUNT = GRID_COLS * GRID_ROWS;

export function DetailOverlay({ item, onClose }: DetailOverlayProps) {
  const [renderedItem, setRenderedItem] = useState<PortfolioItem | null>(item);
  const [isVisible, setIsVisible] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [blocksHidden, setBlocksHidden] = useState<boolean[]>(() =>
    Array.from({ length: BLOCK_COUNT }, () => false),
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timersRef = useRef<number[]>([]);

  // Clear pending reveal timers
  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();

    if (item) {
      setRenderedItem(item);
      setMuted(true);
      setVideoFailed(false);
      setImgFailed(false);
      setBlocksHidden(Array.from({ length: BLOCK_COUNT }, () => false));

      // Trigger CSS clip-path transition on next frame
      const raf = window.requestAnimationFrame(() => {
        setIsVisible(true);
      });

      // Randomly vanish the 5x7 dark-block grid between 300ms and 1000ms
      for (let i = 0; i < BLOCK_COUNT; i++) {
        const delay = 300 + Math.random() * 700;
        const tid = window.setTimeout(() => {
          setBlocksHidden((prev) => {
            if (prev[i]) return prev;
            const next = prev.slice();
            next[i] = true;
            return next;
          });
        }, delay);
        timersRef.current.push(tid);
      }

      return () => {
        window.cancelAnimationFrame(raf);
        clearTimers();
      };
    }

    // Closing transition: pause video immediately and unmount after clip-path completes
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsVisible(false);
    const unmountId = window.setTimeout(() => {
      setRenderedItem(null);
    }, 700);
    timersRef.current.push(unmountId);

    return () => clearTimers();
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  const fallbackPoster = useMemo(() => {
    if (!renderedItem) return '';
    return getProceduralCardDataUrl(renderedItem);
  }, [renderedItem]);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (videoRef.current) {
        videoRef.current.muted = next;
      }
      return next;
    });
  };

  if (!renderedItem) return null;

  const isVideo = renderedItem.mediaType === 'video' && renderedItem.videoPath;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${renderedItem.code} project details`}
      data-testid="detail-overlay"
      className={`detail-overlay ${isVisible ? 'detail-overlay--open' : ''}`}
    >
      <button
        type="button"
        onClick={onClose}
        className="detail-close ui-link ui-small"
        aria-label="Close detail overlay"
      >
        CLOSE
      </button>

      <div className="detail-grid">
        {/* Left media frame with 5x7 vanishing dark-block reveal */}
        <div className="detail-media-col">
          <div className="detail-media-frame">
            {isVideo && !videoFailed ? (
              <>
                <video
                  ref={videoRef}
                  src={renderedItem.videoPath ?? undefined}
                  poster={fallbackPoster}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  controls
                  onError={() => setVideoFailed(true)}
                  className="detail-media-el"
                />
                <button
                  type="button"
                  onClick={toggleMute}
                  className="detail-unmute-btn ui-small"
                  aria-label={muted ? 'Unmute video' : 'Mute video'}
                  aria-pressed={!muted}
                >
                  {muted ? 'UNMUTE' : 'MUTE'}
                </button>
              </>
            ) : (
              <>
                <img
                  src={
                    isVideo || imgFailed
                      ? fallbackPoster
                      : getOverlayImageUrl(renderedItem)
                  }
                  alt={`${renderedItem.code} — ${renderedItem.badge}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="detail-media-el"
                />
                {isVideo && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="detail-unmute-btn ui-small"
                    aria-label={muted ? 'Unmute preview' : 'Mute preview'}
                    aria-pressed={!muted}
                  >
                    {muted ? 'UNMUTE' : 'MUTE'}
                  </button>
                )}
              </>
            )}

            {/* 5x7 dark-block grid overlay */}
            <div className="detail-block-grid" aria-hidden="true">
              {blocksHidden.map((hidden, idx) => (
                <div
                  key={idx}
                  className={`detail-block-cell ${hidden ? 'detail-block-cell--gone' : ''}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right editorial copy & CTA buttons */}
        <div className="detail-info-col">
          <p className="detail-badge ui-small">{renderedItem.badge}</p>
          <h2 className="detail-title">{renderedItem.code}</h2>
          <p className="detail-description">{renderedItem.description}</p>

          <div className="detail-actions">
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="detail-cta ui-small"
            >
              WATCH ON TIKTOK ↗
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="detail-cta ui-small"
            >
              WHATSAPP ME ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
