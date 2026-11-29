import { useEffect, useRef } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  AudioWaveform,
  Layers,
  MapPin,
  Sparkles,
  SunMedium,
  UserPlus,
} from 'lucide-react';
import {
  FULL_CAPABILITIES,
  TIKTOK_URL,
  WHATSAPP_URL,
  type CapabilityItem,
} from '../portfolio/data';

function CapabilityGlyph({ accent }: { accent: CapabilityItem['accent'] }) {
  const iconClass = 'ed-bento-icon-svg';
  switch (accent) {
    case 'sky':
      return <UserPlus className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
    case 'amber':
      return <SunMedium className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
    case 'mint':
      return <MapPin className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
    case 'violet':
      return <AudioWaveform className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
    case 'rose':
      return <Sparkles className={iconClass} strokeWidth={1.6} aria-hidden="true" />;
  }
}

export function EditorialSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (targets.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    targets.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      className="ed-section"
      aria-labelledby="editorial-heading"
    >
      <div className="ed-ambient-top" aria-hidden="true" />

      <div className="ed-container">
        {/* Intro Headline */}
        <header className="ed-header ed-reveal" data-reveal>
          <p className="ed-eyebrow">
            <span>MOHAB MAHER</span>
            <span aria-hidden="true">·</span>
            <span>END-TO-END AI VIDEO DIRECTION</span>
          </p>
          <h2 id="editorial-heading" className="ed-headline">
            Beyond the Reel.{' '}
            <span className="ed-headline-gradient">
              Full-Stack AI Production.
            </span>
          </h2>
          <p className="ed-subhead">
            Concept, generation, character consistency, relighting, sound design,
            and final compositing — directed as one unified pipeline.
          </p>
        </header>

        {/* Honest & Professional Highlight Callout Banner */}
        <div
          className="ed-callout ed-reveal"
          data-reveal
          data-testid="self-funded-callout"
        >
          <div className="ed-callout-glow" aria-hidden="true" />
          <div className="ed-callout-inner">
            <div className="ed-callout-meta">
              <Layers className="ed-callout-icon" strokeWidth={1.6} aria-hidden="true" />
              <span className="ed-mono-kicker">PRODUCTION CONTEXT</span>
            </div>
            <h3 className="ed-callout-title">
              Self-Funded Demos — Built on Limited Credits
            </h3>
            <p className="ed-callout-body">
              The 5 videos in the gallery above are just a fraction of what I can
              build — created independently using limited personal compute and
              free-tier credits. Give me studio tools and production credits, and I
              can direct, generate, and composite anything from scratch.
            </p>
          </div>
        </div>

        {/* Capabilities Bento Grid */}
        <div className="ed-bento-wrap">
          <div className="ed-bento-head ed-reveal" data-reveal>
            <span className="ed-mono-kicker">ON-DEMAND CAPABILITIES</span>
            <h3 className="ed-bento-section-title">
              Built for commercials, music videos, and high-retention campaigns.
            </h3>
          </div>

          <div className="ed-bento-grid" data-testid="capabilities-bento-grid">
            {FULL_CAPABILITIES.map((cap, idx) => (
              <article
                key={cap.num}
                data-reveal
                style={{ transitionDelay: `${idx * 65}ms` }}
                className={`ed-bento-card ed-bento-card--${cap.accent} ${
                  idx < 2 ? 'ed-bento-card--wide' : 'ed-bento-card--standard'
                } ed-reveal`}
              >
                <div className="ed-bento-top">
                  <span className="ed-bento-num">{cap.num}</span>
                  <div className={`ed-bento-icon ed-bento-icon--${cap.accent}`}>
                    <CapabilityGlyph accent={cap.accent} />
                  </div>
                </div>
                <div className="ed-bento-copy">
                  <h4 className="ed-bento-title">{cap.title}</h4>
                  <p className="ed-bento-desc">{cap.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Big Bottom CTA Section */}
        <div
          className="ed-cta-panel ed-reveal"
          data-reveal
          data-testid="bottom-cta-section"
        >
          <div className="ed-cta-glow" aria-hidden="true" />
          <p className="ed-mono-kicker ed-cta-kicker">DIRECT INQUIRIES</p>
          <h3 className="ed-cta-headline">
            Ready to build something impossible?
          </h3>
          <p className="ed-cta-sub">
            Available for brand commercials, creative direction, generative
            production pipelines, and viral short-form video campaigns.
          </p>
          <div className="ed-cta-actions">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ed-pill-btn ed-pill-btn--primary"
            >
              <span>Chat on WhatsApp</span>
              <ArrowUpRight className="ed-pill-arrow" strokeWidth={1.9} aria-hidden="true" />
            </a>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ed-pill-btn ed-pill-btn--secondary"
            >
              <span>Watch More on TikTok</span>
              <ArrowUpRight className="ed-pill-arrow" strokeWidth={1.9} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Minimal Editorial Footer */}
        <footer className="ed-footer">
          <div className="ed-footer-meta">
            <span>Mohab Maher</span>
            <span aria-hidden="true">·</span>
            <span>Full-Stack AI Video Director</span>
            <span aria-hidden="true">·</span>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ed-footer-link"
            >
              @mo.ma7er1
            </a>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="ed-back-top"
            aria-label="Scroll back to top WebGL gallery"
          >
            <span>Back to Gallery</span>
            <ArrowUp className="ed-back-top-icon" strokeWidth={1.7} aria-hidden="true" />
          </button>
        </footer>
      </div>
    </section>
  );
}
