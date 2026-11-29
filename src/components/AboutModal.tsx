import { useEffect } from 'react';
import {
  ABOUT_STATEMENT,
  TIKTOK_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
} from '../portfolio/data';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="about-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="About Mohab Maher"
      data-testid="about-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="about-card">
        <div className="about-card-head">
          <span className="ui-small about-kicker">ABOUT</span>
          <button
            type="button"
            onClick={onClose}
            className="ui-link ui-small"
            aria-label="Close about dialog"
          >
            CLOSE
          </button>
        </div>

        <p className="about-statement">{ABOUT_STATEMENT}</p>

        <div className="about-links">
          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="detail-cta ui-small"
          >
            TIKTOK @MO.MA7ER1 ↗
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="detail-cta ui-small"
          >
            WHATSAPP {WHATSAPP_DISPLAY} ↗
          </a>
        </div>
      </div>
    </div>
  );
}
