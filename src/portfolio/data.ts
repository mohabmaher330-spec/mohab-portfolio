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

export type PaletteKey = 'BLACK' | 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';

export interface PaletteOption {
  key: PaletteKey;
  rgb: [number, number, number];
}

export const TIKTOK_URL = 'https://www.tiktok.com/@mo.ma7er1';
export const WHATSAPP_URL = 'https://wa.me/201064548964';
export const WHATSAPP_DISPLAY = '+20 106 454 8964';

export const CROSS_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_115952_fb332608-6f05-451c-9416-bbba87baffce.mp4';

const CLOUDFRONT_PREFIX =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_';

export function buildProxyImageUrl(id: string, width: 800 | 1100): string {
  const pngUrl = `${CLOUDFRONT_PREFIX}${id}.png`;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(pngUrl)}&w=${width}&q=85`;
}

export function getCardImageUrl(item: PortfolioItem): string {
  if (item.mediaType === 'video') {
    return item.thumbOrId;
  }
  return buildProxyImageUrl(item.thumbOrId, 800);
}

export function getOverlayImageUrl(item: PortfolioItem): string {
  if (item.mediaType === 'video') {
    return item.thumbOrId;
  }
  return buildProxyImageUrl(item.thumbOrId, 1100);
}

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    index: 0,
    code: 'RB SKY',
    badge: 'LIVE WORK · FULL AI SCENE',
    mediaType: 'video',
    thumbOrId: './assets/thumb1.jpg',
    videoPath: './assets/vid1.mp4',
    title: 'RB SKY',
    description:
      'Full AI-generated commercial sequence — skydiving cinematography, helicopter crew, and seamless generative VFX wings built entirely from scratch.',
  },
  {
    index: 1,
    code: 'HALL SKIT',
    badge: 'LIVE WORK · FULL AI SCENE',
    mediaType: 'video',
    thumbOrId: './assets/thumb2.jpg',
    videoPath: './assets/vid2.mp4',
    title: 'HALL SKIT',
    description:
      'End-to-end generative cinema: multi-character narrative scene with consistent lighting, camera motion, and synced dialogue.',
  },
  {
    index: 2,
    code: 'SWP 01',
    badge: 'LIVE WORK · CHARACTER SWAP',
    mediaType: 'video',
    thumbOrId: './assets/thumb3.jpg',
    videoPath: './assets/vid3.mp4',
    title: 'SWP 01',
    description:
      'High-precision AI character replacement preserving real-world body kinematics, camera movement, and natural lighting. Part of my viral TikTok series (@mo.ma7er1).',
  },
  {
    index: 3,
    code: 'SWP 02',
    badge: 'LIVE WORK · CHARACTER SWAP',
    mediaType: 'video',
    thumbOrId: './assets/thumb4.jpg',
    videoPath: './assets/vid4.mp4',
    title: 'SWP 02',
    description:
      'Seamless identity and performance transfer with frame-accurate facial expressions, lip-sync, and shadow matching.',
  },
  {
    index: 4,
    code: '3D TOON',
    badge: 'LIVE WORK · 3D & CARTOON AI',
    mediaType: 'video',
    thumbOrId: './assets/thumb5.jpg',
    videoPath: './assets/vid5.mp4',
    title: '3D TOON',
    description:
      'Stylized 3D Pixar/cartoon AI animation with expressive character acting, custom environments, and synchronized voice.',
  },
  {
    index: 5,
    code: 'CHR INSRT',
    badge: 'CAPABILITY · ON-DEMAND',
    mediaType: 'image',
    thumbOrId: '115951_dfbb63e2-69b4-466d-9ad7-f4f7de9cd24c',
    videoPath: null,
    title: 'CHR INSRT',
    description:
      'Character Insertion — I can insert any real person, brand mascot, or fictional character into any existing video footage they were never filmed in, matching perspective and motion.',
  },
  {
    index: 6,
    code: 'RELIGHT',
    badge: 'CAPABILITY · ON-DEMAND',
    mediaType: 'image',
    thumbOrId: '115952_fa09b8fe-2f53-4d81-9284-5d78071532bd',
    videoPath: null,
    title: 'RELIGHT',
    description:
      'AI Relighting — Complete post-production lighting transformation. Turn daylight into neon night, add cinematic rim lights, or match studio lighting on any footage.',
  },
  {
    index: 7,
    code: 'LOC SWP',
    badge: 'CAPABILITY · ON-DEMAND',
    mediaType: 'image',
    thumbOrId: '115845_9e7421de-5902-47f8-81a3-d02392c56fb0',
    videoPath: null,
    title: 'LOC SWP',
    description:
      'Environment & Location Swap — Replace backgrounds and entire filming locations with photorealistic 3D worlds while locking to the original camera track.',
  },
  {
    index: 8,
    code: 'VOX LAB',
    badge: 'CAPABILITY · ON-DEMAND',
    mediaType: 'image',
    thumbOrId: '115844_e3917370-94ca-4fde-b231-938c6630c739',
    videoPath: null,
    title: 'VOX LAB',
    description:
      'AI Audio, Voice & Lip-Sync — Voice cloning, dialogue editing, multilingual dubbing with frame-accurate lip-sync, and custom AI sound design.',
  },
  {
    index: 9,
    code: 'AI VFX',
    badge: 'CAPABILITY · ON-DEMAND',
    mediaType: 'image',
    thumbOrId: '115844_68bb6bd9-4c0b-4fa9-b6ae-e521d48fabeb',
    videoPath: null,
    title: 'AI VFX',
    description:
      'Generative VFX & Cartoonization — Fire, flight, morphing transitions, 3D elements, and full live-action-to-cartoon pipelines built fast for commercial production.',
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
  'MOHAB MAHER — FULL-STACK AI VIDEO DIRECTOR · CHARACTER SWAP · FULL AI SCENES · RELIGHTING · LOCATION SWAP · VOICE & VFX · 5M+ VIEWS ON TIKTOK';
