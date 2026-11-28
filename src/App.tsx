/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ConfessionPage } from './components/ConfessionPage';
import { CoverScreen } from './components/CoverScreen';
import {
  incrementKeepsakeHeart,
  loadKeepsakeSnapshot,
  removeKeepsakeReply,
  saveKeepsakeReply,
} from './utils/keepsakeStore';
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
      const snapshot = await loadKeepsakeSnapshot();
      setReplies(snapshot.replies);
      setHeartsCount(snapshot.hearts);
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
    window.scrollTo(0, 0);
  }

  async function handleAddReply(input: {
    senderName: string;
    mood: string;
    message: string;
  }) {
    const saved = await saveKeepsakeReply(input);
    setReplies((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
  }

  async function handleDeleteReply(id: string) {
    await removeKeepsakeReply(id);
    setReplies((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSendHeart() {
    const updatedHearts = await incrementKeepsakeHeart();
    setHeartsCount(updatedHearts);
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
