export type MediaType = 'video' | 'image';

export interface PortfolioItem {
  index: number;
  code: string;
  badge: string;
  mediaType: MediaType;
  thumbOrId: string;
  videoPath: string | null;
  title: string;
  description: string;
}

export interface CapabilityItem {
  num: string;
  title: string;
  description: string;
  accent: 'sky' | 'amber' | 'mint' | 'violet' | 'rose';
}

export type PaletteKey = 'BLACK' | 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';

export interface PaletteOption {
  key: PaletteKey;
  rgb: [number, number, number];
}

export const TIKTOK_URL = 'https://www.tiktok.com/@mo.ma7er1';
export const WHATSAPP_URL = 'https://wa.me/201064548964';

export const CROSS_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_115952_fb332608-6f05-451c-9416-bbba87baffce.mp4';

export function getCardImageUrl(item: PortfolioItem): string {
  return item.thumbOrId;
}

export function getOverlayImageUrl(item: PortfolioItem): string {
  return item.thumbOrId;
}

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    index: 0,
    code: 'RED BULL SKY',
    badge: 'LIVE WORK · FULL AI SCENE',
    mediaType: 'video',
    thumbOrId: './assets/thumb1.jpg',
    videoPath: './assets/vid1.mp4',
    title: 'RED BULL SKY',
    description:
      'Full AI-generated commercial sequence — skydiving cinematography, helicopter crew, and seamless generative visual effects wings built entirely from scratch.',
  },
  {
    index: 1,
    code: 'HALLWAY SCENE',
    badge: 'LIVE WORK · FULL AI SCENE',
    mediaType: 'video',
    thumbOrId: './assets/thumb2.jpg',
    videoPath: './assets/vid2.mp4',
    title: 'HALLWAY SCENE',
    description:
      'End-to-end generative cinema: multi-character narrative scene with consistent lighting, camera motion, and synced dialogue.',
  },
  {
    index: 2,
    code: 'CHARACTER SWAP 01',
    badge: 'LIVE WORK · CHARACTER SWAP',
    mediaType: 'video',
    thumbOrId: './assets/thumb3.jpg',
    videoPath: './assets/vid3.mp4',
    title: 'CHARACTER SWAP 01',
    description:
      'High-precision AI character replacement preserving real-world body kinematics, camera movement, and natural lighting. Part of my viral TikTok series (@mo.ma7er1).',
  },
  {
    index: 3,
    code: 'CHARACTER SWAP 02',
    badge: 'LIVE WORK · CHARACTER SWAP',
    mediaType: 'video',
    thumbOrId: './assets/thumb4.jpg',
    videoPath: './assets/vid4.mp4',
    title: 'CHARACTER SWAP 02',
    description:
      'Seamless identity and performance transfer with frame-accurate facial expressions, lip-sync, and shadow matching.',
  },
  {
    index: 4,
    code: '3D CARTOON',
    badge: 'LIVE WORK · 3D & CARTOON AI',
    mediaType: 'video',
    thumbOrId: './assets/thumb5.jpg',
    videoPath: './assets/vid5.mp4',
    title: '3D CARTOON',
    description:
      'Stylized 3D Pixar and cartoon AI animation with expressive character acting, custom environments, and synchronized voice.',
  },
];

export const FULL_CAPABILITIES: CapabilityItem[] = [
  {
    num: '01',
    title: 'Character Insertion',
    description:
      'Place any real person, actor, or brand mascot into any existing video footage they were never filmed in, with matched lighting and perspective.',
    accent: 'sky',
  },
  {
    num: '02',
    title: 'AI Relighting',
    description:
      'Completely transform the lighting, mood, or time of day of any shot in post-production without reshooting.',
    accent: 'amber',
  },
  {
    num: '03',
    title: 'Location & Background Swap',
    description:
      'Replace backgrounds and entire filming locations with photorealistic 3D worlds locked to the original camera movement.',
    accent: 'mint',
  },
  {
    num: '04',
    title: 'AI Voice, Dubbing & Lip-Sync',
    description:
      'Voice cloning, dialogue modification, and frame-accurate multilingual lip-syncing.',
    accent: 'violet',
  },
  {
    num: '05',
    title: 'Generative Visual Effects & 3D Cartoonization',
    description:
      'Fire, flight, surreal transitions, 3D elements, and full live-action-to-cartoon pipelines.',
    accent: 'rose',
  },
];

export const PALETTES: PaletteOption[] = [
  { key: 'BLACK', rgb: [0.055, 0.055, 0.065] },
  { key: 'RED', rgb: [0.085, 0.05, 0.06] },
  { key: 'GREEN', rgb: [0.059, 0.055, 0.078] },
  { key: 'YELLOW', rgb: [0.08, 0.075, 0.05] },
  { key: 'BLUE', rgb: [0.05, 0.06, 0.09] },
];

export const DEFAULT_PALETTE: PaletteKey = 'GREEN';

export const ABOUT_STATEMENT =
  'MOHAB MAHER — FULL-STACK AI VIDEO DIRECTOR · CHARACTER SWAP · FULL AI SCENES · AI RELIGHTING · LOCATION & BACKGROUND SWAP · VOICE, DUBBING & VISUAL EFFECTS · 5M+ VIEWS ON TIKTOK';
