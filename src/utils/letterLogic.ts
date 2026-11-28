export interface LetterContent {
  to: string;
  from: string;
  headline: string;
  message: string;
  closing: string;
}

export interface ReplyEntry {
  id: string;
  senderName: string;
  mood: string;
  message: string;
  createdAt: string;
}

export const REPLY_MOODS = [
  'I feel the same way',
  'You made me smile',
  'Let us talk soon',
  'Always here for you',
] as const;

export type ReplyMood = (typeof REPLY_MOODS)[number];

export const DEFAULT_LETTER: LetterContent = {
  to: 'Penguin',
  from: 'Someone Who Adores You',
  headline: 'I Love You',
  message:
    'I have been carrying this in my heart for so long, and I do not want to keep it quiet anymore. I love you totally — the way you light up an ordinary day, the warmth of your voice, and every small detail that makes you who you are.\n\nBeing around you feels like home. No matter what comes next, I wanted you to know that you have all of my heart.',
  closing: 'With everything I have,',
};

export interface ValidationResult {
  valid: boolean;
  error?: string;
  sanitized?: {
    senderName: string;
    mood: string;
    message: string;
  };
}

export function validateReplyInput(input: {
  senderName?: string;
  mood?: string;
  message?: string;
}): ValidationResult {
  const rawName = (input.senderName ?? '').trim();
  const rawMessage = (input.message ?? '').trim();
  const rawMood = (input.mood ?? '').trim();

  if (rawName.length > 60) {
    return {
      valid: false,
      error: 'Please keep your name under 60 characters.',
    };
  }

  if (rawMessage.length < 2) {
    return {
      valid: false,
      error: 'Please write a short message before sending your reply.',
    };
  }

  if (rawMessage.length > 1000) {
    return {
      valid: false,
      error: 'Please keep your reply under 1,000 characters.',
    };
  }

  const allowedMood = REPLY_MOODS.includes(rawMood as ReplyMood) ? rawMood : '';

  return {
    valid: true,
    sanitized: {
      senderName: rawName.length > 0 ? rawName : 'Someone Special',
      mood: allowedMood,
      message: rawMessage,
    },
  };
}

export function parseLetterFromSearch(search: string): LetterContent {
  const params = new URLSearchParams(search);
  const to = (params.get('to') ?? '').trim().slice(0, 60);
  const from = (params.get('from') ?? '').trim().slice(0, 60);
  const msg = (params.get('msg') ?? '').trim().slice(0, 1200);

  return {
    to: to || DEFAULT_LETTER.to,
    from: from || DEFAULT_LETTER.from,
    headline: DEFAULT_LETTER.headline,
    message: msg || DEFAULT_LETTER.message,
    closing: DEFAULT_LETTER.closing,
  };
}

export function buildShareSearch(letter: {
  to: string;
  from: string;
  message: string;
}): string {
  const params = new URLSearchParams();
  const to = letter.to.trim();
  const from = letter.from.trim();
  const message = letter.message.trim();

  if (to && to !== DEFAULT_LETTER.to) {
    params.set('to', to.slice(0, 60));
  }
  if (from && from !== DEFAULT_LETTER.from) {
    params.set('from', from.slice(0, 60));
  }
  if (message && message !== DEFAULT_LETTER.message) {
    params.set('msg', message.slice(0, 1200));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function resolveViewFromLocation(
  pathname: string,
  search: string
): 'cover' | 'letter' {
  const params = new URLSearchParams(search);
  if (params.get('autostart') === '1') {
    return 'letter';
  }
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/love' || normalized === '/letter') {
    return 'letter';
  }
  return 'cover';
}

export function formatReplyTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Just now';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export interface FloatingHeartParticle {
  id: string;
  originX: number;
  originY: number;
  driftX: number;
  riseY: number;
  sizePx: number;
  rotateDeg: number;
  delaySec: number;
  durationSec: number;
}

export function createFloatingHeartBurst(
  originX: number,
  originY: number,
  seed: number = Date.now(),
  count: number = 6
): FloatingHeartParticle[] {
  const safeCount = Math.max(1, Math.min(8, Math.floor(count)));
  const particles: FloatingHeartParticle[] = [];

  for (let i = 0; i < safeCount; i++) {
    const spreadRatio = safeCount === 1 ? 0 : i / (safeCount - 1) - 0.5;
    const jitter = ((seed + i * 37) % 21) - 10;
    particles.push({
      id: `${seed}-${i}`,
      originX,
      originY,
      driftX: Math.round(spreadRatio * 140 + jitter),
      riseY: -190 - ((seed + i * 53) % 100),
      sizePx: 26 + ((i * 5 + (seed % 4)) % 14),
      rotateDeg: Math.round(spreadRatio * 26),
      delaySec: Number((i * 0.06).toFixed(3)),
      durationSec: Number((1.75 + ((i % 3) * 0.2)).toFixed(2)),
    });
  }

  return particles;
}
