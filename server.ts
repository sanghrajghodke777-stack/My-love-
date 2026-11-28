import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

interface ReplyRecord {
  id: string;
  senderName: string;
  mood: string;
  message: string;
  createdAt: string;
}

const ALLOWED_MOODS = new Set([
  'I feel the same way',
  'You made me smile',
  'Let us talk soon',
  'Always here for you',
]);

const DATA_DIR = path.resolve(process.cwd(), '.data');
const REPLIES_FILE = path.join(DATA_DIR, 'replies.json');

let memoryReplies: ReplyRecord[] = [];
let memoryHearts = 0;

interface StoreData {
  replies: ReplyRecord[];
  hearts: number;
}

async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(REPLIES_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const replies = Array.isArray(parsed.replies) ? parsed.replies : [];
    const hearts = typeof parsed.hearts === 'number' && parsed.hearts >= 0 ? parsed.hearts : 0;
    memoryReplies = replies;
    memoryHearts = hearts;
    return { replies, hearts };
  } catch {
    return { replies: memoryReplies, hearts: memoryHearts };
  }
}

async function writeStore(data: StoreData): Promise<void> {
  memoryReplies = data.replies;
  memoryHearts = data.hearts;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(REPLIES_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Fallback to in-memory store if filesystem is read-only
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/replies', async (_req, res) => {
    const store = await readStore();
    res.json({
      replies: store.replies,
      hearts: store.hearts,
    });
  });

  app.post('/api/replies', async (req, res) => {
    const body = req.body ?? {};
    const rawName = typeof body.senderName === 'string' ? body.senderName.trim() : '';
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const rawMood = typeof body.mood === 'string' ? body.mood.trim() : '';

    if (rawName.length > 60) {
      res.status(400).json({ error: 'Please keep your name under 60 characters.' });
      return;
    }

    if (rawMessage.length < 2) {
      res.status(400).json({ error: 'Please write a short message before sending your reply.' });
      return;
    }

    if (rawMessage.length > 1000) {
      res.status(400).json({ error: 'Please keep your reply under 1,000 characters.' });
      return;
    }

    const reply: ReplyRecord = {
      id: crypto.randomUUID(),
      senderName: rawName.length > 0 ? rawName : 'Someone Special',
      mood: ALLOWED_MOODS.has(rawMood) ? rawMood : '',
      message: rawMessage,
      createdAt: new Date().toISOString(),
    };

    const store = await readStore();
    const updated: StoreData = {
      replies: [reply, ...store.replies].slice(0, 100),
      hearts: store.hearts,
    };
    await writeStore(updated);

    res.status(201).json({ reply, hearts: updated.hearts });
  });

  app.post('/api/hearts', async (_req, res) => {
    const store = await readStore();
    const updated: StoreData = {
      replies: store.replies,
      hearts: store.hearts + 1,
    };
    await writeStore(updated);
    res.json({ hearts: updated.hearts });
  });

  app.delete('/api/replies/:id', async (req, res) => {
    const { id } = req.params;
    const store = await readStore();
    const filtered = store.replies.filter((item) => item.id !== id);
    if (filtered.length === store.replies.length) {
      res.status(404).json({ error: 'Reply not found.' });
      return;
    }
    await writeStore({ replies: filtered, hearts: store.hearts });
    res.json({ ok: true });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
