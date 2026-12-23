/**
 * Everything the Broadcast section shows. The section component holds layout
 * and behaviour only; copy, figures and image metadata live here.
 */

export interface StatTile {
  label: string;
  /** As shown on the page. */
  value: string;
  /** Small unit after the figure, where the label alone does not say it. */
  unit?: string;
}

export interface RadarSpoke {
  label: string;
  /** As shown at the end of the spoke. */
  value: string;
  /** The same figure as a number, used only to place its point on the log scale. */
  amount: number;
}

export interface ReelPoster {
  /** File name without the extension: the poster in REEL_IMAGE_DIR and the preview clip in REEL_VIDEO_DIR. */
  file: string;
  /** The on-screen title of the reel. */
  title: string;
  /** The reel's own page on Instagram. */
  url: string;
  /**
   * Vertical object-position, in percent, shared by the poster and its clip.
   * Both are 9:16 frames with black letterbox above and below the picture,
   * and the band sits at a slightly different height in each one.
   */
  focusY: number;
}

export interface LifePhoto {
  /** File name in /assets/images/life, without the extension. */
  file: string;
  caption: string;
  alt: string;
  /** Intrinsic pixel size of the file, so the layout is fixed before it loads. */
  width: number;
  height: number;
}

export const REEL_IMAGE_DIR = '/assets/images/reels';
export const REEL_VIDEO_DIR = '/assets/video/reels';
export const LIFE_IMAGE_DIR = '/assets/images/life';

/**
 * Hover previews on the reel cards: a 5 s silent clip that plays in place of
 * the poster while a card is hovered or keyboard-focused. Set to `false` to
 * turn the clips off everywhere; the cards keep their lift and their links.
 * Even when on, no clip is requested on touch screens, under reduced motion
 * or with Save-Data, and never before the first hover.
 */
export const HOVER_PREVIEWS = true;

/** Intrinsic size of every reel poster. */
export const REEL_POSTER_SIZE = { width: 540, height: 960 } as const;

export const channel = {
  handle: '@primus.builds',
  platform: 'Instagram',
  profileUrl: 'https://www.instagram.com/primus.builds/',
  displayLine: 'AI Engineer',
  intro:
    'I run @primus.builds on Instagram: short Hinglish tech and career reels about AI engineering, getting hired, and building with AI. The figures are from the account, and the photos under them are the life around the work.',
  cta: 'Follow @primus.builds',
} as const;

/** Headings and readout labels, kept with the rest of the copy. */
export const labels = {
  statsTitle: 'Channel stats',
  radarScale: 'Log scale',
  reelsTitle: 'Selected reels',
  lifeTitle: 'Off the keyboard',
  newTab: 'opens Instagram in a new tab',
} as const;

/*
  Followers, top reel views and combined views are the owner's own figures,
  supplied on 2026-12-23, and the page says so (`source`). No period is
  claimed for any of them.

  Followers: the public profile showed 10.2K on 2026-12-23. 15K is the owner's
  stated figure, to be live once the count crosses it.

  Most likes (18.8K) and most comments (1.6K) on a single reel were read from
  the public reel pages on 2026-12-23.

  None of these figures is tied to a specific reel: do not attach any of them
  to a card in `reels` below.
*/
export const stats = {
  source: 'Owner-reported, Dec 2026',
  tiles: [
    { label: 'Followers', value: '15K' },
    { label: 'Combined views', value: '5M+' },
    { label: 'Top reel', value: '700K', unit: 'views' },
  ] satisfies StatTile[],
  /** Clockwise from the top spoke. "5M+" is plotted at 5M, its floor. */
  radar: [
    { label: 'Followers', value: '15K', amount: 15_000 },
    { label: 'Combined views', value: '5M+', amount: 5_000_000 },
    { label: 'Top reel views', value: '700K', amount: 700_000 },
    { label: 'Most likes on a reel', value: '18.8K', amount: 18_800 },
    { label: 'Most comments on a reel', value: '1.6K', amount: 1_600 },
  ] satisfies RadarSpoke[],
};

/**
 * One log scale for every spoke of the radar. The centre is 10^RADAR_MIN_EXP
 * (a log axis has no zero) and each ring is one decade further out.
 */
export const RADAR_MIN_EXP = 2;
export const RADAR_RINGS = [
  { label: '1K', amount: 1_000 },
  { label: '10K', amount: 10_000 },
  { label: '100K', amount: 100_000 },
  { label: '1M', amount: 1_000_000 },
  { label: '10M', amount: 10_000_000 },
] as const;

/* Newest first. Each entry links to its own reel; no view figure belongs to any of them. */
export const reels: ReelPoster[] = [
  {
    file: 'christmas-gift',
    title: 'Christmas Gift',
    url: 'https://www.instagram.com/reel/DhPbl-azZvq/',
    focusY: 44,
  },
  {
    file: 'share-everything-free',
    title: 'B.Tech CS/IT: Share Everything for Free',
    url: 'https://www.instagram.com/reel/DhNdWj3TGhh/',
    focusY: 46,
  },
  {
    file: 'profile-optimization',
    title: 'Profile Optimization',
    url: 'https://www.instagram.com/reel/Dg9_-_4T90z/',
    focusY: 50,
  },
  {
    file: 'coding-aura',
    title: 'Coding Aura: Helping Parents',
    url: 'https://www.instagram.com/reel/DgxAsOrzJBn/',
    focusY: 43,
  },
  {
    file: 'december-hiring',
    title: '50+ December 2026 Hiring',
    url: 'https://www.instagram.com/reel/DgpQsBfv5Nw/',
    focusY: 47,
  },
  {
    file: 'ai-bro-before-exam',
    title: 'POV: You Call Your AI Bro Before Exam',
    url: 'https://www.instagram.com/reel/DgmMI8Fv-Is/',
    focusY: 46,
  },
  {
    file: 'hacking-with-ai',
    title: 'Hacking Using AI',
    url: 'https://www.instagram.com/reel/DgciliAzIMu/',
    focusY: 43,
  },
];

/* Ordered for rhythm: stage, build, travel and lifting alternate. */
export const life: LifePhoto[] = [
  {
    file: 'iitg-talk',
    caption: 'On stage, IIT Guwahati',
    alt: 'Debangan speaking at a wooden lectern on a stage.',
    width: 825,
    height: 1100,
  },
  {
    file: 'terrace-3am',
    caption: 'Terrace, 3 AM',
    alt: 'A laptop with a rainbow-lit keyboard on a terrace ledge at night, city lights behind it.',
    width: 1100,
    height: 825,
  },
  {
    file: 'meghalaya-ridge',
    caption: 'Meghalaya',
    alt: 'Debangan at a railing, pointing across green ridges and a deep valley under a clouded sky.',
    width: 1100,
    height: 825,
  },
  {
    file: 'deadlift-200',
    caption: '200 kg deadlift',
    alt: 'Debangan standing tall with a loaded barbell in a gym, wearing a lifting belt.',
    width: 911,
    height: 1100,
  },
  {
    file: 'hackathon',
    caption: 'Hackathon floor',
    alt: 'Debangan typing on a laptop at a table in a large hall, other participants seated behind.',
    width: 825,
    height: 1100,
  },
  {
    file: 'iitg-sign',
    caption: 'IITG campus',
    alt: 'Debangan leaning on tall white IITG letters on a lawn beside the campus lake.',
    width: 825,
    height: 1100,
  },
  {
    file: 'kaggle-expert',
    caption: 'Kaggle Expert',
    alt: 'Debangan giving a thumbs up next to a laptop showing a Kaggle profile page.',
    width: 1100,
    height: 825,
  },
  {
    file: 'kamakhya',
    caption: 'Kamakhya Temple',
    alt: 'Debangan in front of the domed stone Kamakhya Temple under a clear blue sky.',
    width: 825,
    height: 1100,
  },
  {
    file: 'google-cloud-desk',
    caption: 'Google Cloud swag',
    alt: 'A desk with a laptop showing the Google Cloud logo, a backlit keyboard, and Google Cloud stickers and a lamp.',
    width: 1100,
    height: 825,
  },
  {
    file: 'university-presentation',
    caption: 'Presentation day',
    alt: 'Debangan reading through a folder while leaning on a glass railing in a university atrium.',
    width: 825,
    height: 1100,
  },
  {
    file: 'riverfront',
    caption: 'Riverfront, dusk',
    alt: 'Debangan on wide riverfront steps at dusk, the river and a bridge behind him.',
    width: 1100,
    height: 825,
  },
  {
    file: 'gym',
    caption: 'Gym',
    alt: 'Debangan taking a mirror photo in a gym lit with blue and pink neon, dumbbell racks behind.',
    width: 825,
    height: 1100,
  },
  {
    file: 'srm-gate',
    caption: 'SRM University AP',
    alt: 'Debangan standing beside the SRM University AP sign at the campus entrance.',
    width: 1100,
    height: 825,
  },
  {
    file: 'iitg-campus',
    caption: 'IIT Guwahati',
    alt: 'Debangan on the IIT Guwahati campus wearing a white and red gamosa and holding a folder.',
    width: 732,
    height: 1100,
  },
  {
    file: 'rain',
    caption: 'Rain',
    alt: 'Debangan standing on wet grass at night, rain falling through the light of a street lamp.',
    width: 825,
    height: 1100,
  },
];
