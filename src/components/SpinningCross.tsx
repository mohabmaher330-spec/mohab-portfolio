import { useState } from 'react';
import { CROSS_VIDEO_URL } from '../portfolio/data';

interface SpinningCrossProps {
  hidden: boolean;
  onClick: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  fallbackRef: React.RefObject<HTMLDivElement | null>;
}

export function SpinningCross({
  hidden,
  onClick,
  videoRef,
  fallbackRef,
}: SpinningCrossProps) {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Jump ahead 3 to 6 portfolio works"
      data-testid="spinning-cross-btn"
      className={`cross-wrap ${hidden ? 'ui-faded' : ''}`}
      tabIndex={hidden ? -1 : 0}
    >
      {!videoFailed ? (
        <video
          ref={videoRef}
          src={CROSS_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          crossOrigin="anonymous"
          onError={() => setVideoFailed(true)}
          className="cross-video"
        />
      ) : (
        <div className="cross-fallback-stage" aria-hidden="true">
          <div ref={fallbackRef} className="cross-fallback-glyph">
            <svg viewBox="0 0 80 80" width="52" height="52" fill="none">
              <path
                d="M40 8V72M8 40H72"
                stroke="#e7e4ee"
                strokeWidth="3.5"
                strokeLinecap="square"
              />
              <circle cx="40" cy="40" r="5" fill="#e7e4ee" />
            </svg>
          </div>
        </div>
      )}
    </button>
  );
}
