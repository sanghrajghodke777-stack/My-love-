import test from 'node:test';
import assert from 'node:assert/strict';
import {
  StorageLike,
  createLocalReply,
  readLocalSnapshot,
  writeLocalSnapshot,
} from './keepsakeStore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('readLocalSnapshot returns empty default when storage is blank or corrupted', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(readLocalSnapshot(storage), { replies: [], hearts: 0 });

  storage.setItem('yours_always_keepsake_v1', '{not valid json');
  assert.deepEqual(readLocalSnapshot(storage), { replies: [], hearts: 0 });
});

test('writeLocalSnapshot and readLocalSnapshot persist replies and hearts cleanly', () => {
  const storage = createMemoryStorage();
  const reply = createLocalReply({
    senderName: 'Penguin',
    mood: 'I feel the same way',
    message: 'You are my favorite too.',
  });

  writeLocalSnapshot({ replies: [reply], hearts: 4 }, storage);
  const loaded = readLocalSnapshot(storage);
  assert.equal(loaded.hearts, 4);
  assert.equal(loaded.replies.length, 1);
  assert.equal(loaded.replies[0].senderName, 'Penguin');
});
