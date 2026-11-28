import { ReplyEntry } from './letterLogic';

export interface KeepsakeSnapshot {
  replies: ReplyEntry[];
  hearts: number;
}

const LOCAL_STORAGE_KEY = 'yours_always_keepsake_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readLocalSnapshot(
  storage: StorageLike | null = getBrowserStorage()
): KeepsakeSnapshot {
  if (!storage) {
    return { replies: [], hearts: 0 };
  }
  try {
    const raw = storage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { replies: [], hearts: 0 };
    const parsed = JSON.parse(raw) as Partial<KeepsakeSnapshot>;
    const replies = Array.isArray(parsed.replies) ? parsed.replies : [];
    const hearts =
      typeof parsed.hearts === 'number' && parsed.hearts >= 0
        ? parsed.hearts
        : 0;
    return { replies, hearts };
  } catch {
    return { replies: [], hearts: 0 };
  }
}

export function writeLocalSnapshot(
  snapshot: KeepsakeSnapshot,
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

async function parseJsonIfValid<T>(response: Response): Promise<T | null> {
  if (!response.ok) return null;
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function createLocalReply(input: {
  senderName: string;
  mood: string;
  message: string;
}): ReplyEntry {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return {
    id,
    senderName: input.senderName,
    mood: input.mood,
    message: input.message,
    createdAt: new Date().toISOString(),
  };
}

export async function loadKeepsakeSnapshot(): Promise<KeepsakeSnapshot> {
  const local = readLocalSnapshot();
  try {
    const response = await fetch('/api/replies');
    const data = await parseJsonIfValid<Partial<KeepsakeSnapshot>>(response);
    if (data && Array.isArray(data.replies)) {
      const serverSnapshot: KeepsakeSnapshot = {
        replies: data.replies,
        hearts:
          typeof data.hearts === 'number' && data.hearts >= 0
            ? data.hearts
            : local.hearts,
      };
      writeLocalSnapshot(serverSnapshot);
      return serverSnapshot;
    }
  } catch {
    // Fallback to local snapshot when backend is unavailable
  }
  return local;
}

export async function saveKeepsakeReply(input: {
  senderName: string;
  mood: string;
  message: string;
}): Promise<ReplyEntry> {
  const local = readLocalSnapshot();
  try {
    const response = await fetch('/api/replies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (response.status === 400) {
      const errData = await parseJsonIfValid<{ error?: string }>(response);
      throw new Error(errData?.error ?? 'Please check your reply and try again.');
    }

    const data = await parseJsonIfValid<{ reply?: ReplyEntry; hearts?: number }>(
      response
    );
    if (data?.reply) {
      writeLocalSnapshot({
        replies: [data.reply, ...local.replies.filter((r) => r.id !== data.reply!.id)].slice(0, 100),
        hearts: typeof data.hearts === 'number' ? data.hearts : local.hearts,
      });
      return data.reply;
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Please ')) {
      throw err;
    }
  }

  const fallbackReply = createLocalReply(input);
  writeLocalSnapshot({
    replies: [fallbackReply, ...local.replies].slice(0, 100),
    hearts: local.hearts,
  });
  return fallbackReply;
}

export async function removeKeepsakeReply(id: string): Promise<void> {
  const local = readLocalSnapshot();
  const nextReplies = local.replies.filter((item) => item.id !== id);
  writeLocalSnapshot({ replies: nextReplies, hearts: local.hearts });

  try {
    await fetch(`/api/replies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    // Local deletion already applied
  }
}

export async function incrementKeepsakeHeart(): Promise<number> {
  const local = readLocalSnapshot();
  const optimistic = local.hearts + 1;
  writeLocalSnapshot({ replies: local.replies, hearts: optimistic });

  try {
    const response = await fetch('/api/hearts', { method: 'POST' });
    const data = await parseJsonIfValid<{ hearts?: number }>(response);
    if (typeof data?.hearts === 'number') {
      writeLocalSnapshot({ replies: local.replies, hearts: data.hearts });
      return data.hearts;
    }
  } catch {
    // Keep optimistic local heart count
  }
  return optimistic;
}
