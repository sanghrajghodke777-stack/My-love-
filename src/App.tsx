/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ConfessionPage } from './components/ConfessionPage';
import { CoverScreen } from './components/CoverScreen';
import {
  LetterContent,
  ReplyEntry,
  parseLetterFromSearch,
  resolveViewFromLocation,
} from './utils/letterLogic';

export default function App() {
  const [view, setView] = useState<'cover' | 'letter'>(() =>
    resolveViewFromLocation(window.location.pathname, window.location.search)
  );
  const [letter, setLetter] = useState<LetterContent>(() =>
    parseLetterFromSearch(window.location.search)
  );

  const [replies, setReplies] = useState<ReplyEntry[]>([]);
  const [heartsCount, setHeartsCount] = useState(0);
  const [repliesLoading, setRepliesLoading] = useState(true);
  const [repliesError, setRepliesError] = useState<string | null>(null);

  const fetchReplies = useCallback(async () => {
    setRepliesLoading(true);
    setRepliesError(null);
    try {
      const response = await fetch('/api/replies');
      if (!response.ok) {
        throw new Error('Could not load saved replies.');
      }
      const data = (await response.json()) as {
        replies?: ReplyEntry[];
        hearts?: number;
      };
      setReplies(Array.isArray(data.replies) ? data.replies : []);
      setHeartsCount(typeof data.hearts === 'number' ? data.hearts : 0);
    } catch {
      setRepliesError('Unable to load replies right now.');
    } finally {
      setRepliesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReplies();
  }, [fetchReplies]);

  useEffect(() => {
    function handlePopState() {
      setView(
        resolveViewFromLocation(window.location.pathname, window.location.search)
      );
      setLetter(parseLetterFromSearch(window.location.search));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function navigateTo(target: 'cover' | 'letter', customSearch?: string) {
    const search = customSearch ?? window.location.search;
    const targetPath = target === 'letter' ? '/love' : '/';
    const cleanedSearch = search.replace(/^\?autostart=1&?/, '?').replace(/^\?$/, '');
    const nextUrl = `${targetPath}${cleanedSearch}`;
    window.history.pushState(null, '', nextUrl);
    setView(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  async function handleAddReply(input: {
    senderName: string;
    mood: string;
    message: string;
  }) {
    const response = await fetch('/api/replies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    const data = (await response.json()) as {
      reply?: ReplyEntry;
      error?: string;
    };

    if (!response.ok || !data.reply) {
      throw new Error(data.error ?? 'Could not save your reply.');
    }

    setReplies((prev) => [data.reply!, ...prev]);
  }

  async function handleDeleteReply(id: string) {
    const response = await fetch(`/api/replies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (response.ok) {
      setReplies((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function handleSendHeart() {
    try {
      const response = await fetch('/api/hearts', { method: 'POST' });
      if (response.ok) {
        const data = (await response.json()) as { hearts?: number };
        if (typeof data.hearts === 'number') {
          setHeartsCount(data.hearts);
          return;
        }
      }
    } catch {
      // Optimistic fallback below
    }
    setHeartsCount((prev) => prev + 1);
  }

  return view === 'cover' ? (
    <CoverScreen
      letter={letter}
      onOpenLetter={() => navigateTo('letter')}
    />
  ) : (
    <ConfessionPage
      letter={letter}
      heartsCount={heartsCount}
      replies={replies}
      repliesLoading={repliesLoading}
      repliesError={repliesError}
      onBackToCover={() => navigateTo('cover')}
      onSendHeart={handleSendHeart}
      onRetryReplies={fetchReplies}
      onAddReply={handleAddReply}
      onDeleteReply={handleDeleteReply}
    />
  );
}
