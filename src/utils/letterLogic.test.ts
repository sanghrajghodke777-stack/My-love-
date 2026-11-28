import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LETTER,
  buildShareSearch,
  createFloatingHeartBurst,
  formatReplyTimestamp,
  parseLetterFromSearch,
  resolveViewFromLocation,
  validateReplyInput,
} from './letterLogic';

test('validateReplyInput rejects empty or overly short messages', () => {
  const emptyResult = validateReplyInput({ senderName: 'Alex', message: '   ' });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.error);

  const singleChar = validateReplyInput({ message: 'a' });
  assert.equal(singleChar.valid, false);
});

test('validateReplyInput accepts valid reply and fills default name when omitted', () => {
  const res = validateReplyInput({
    senderName: '',
    mood: 'I feel the same way',
    message: 'You have no idea how long I waited to hear this.',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.sanitized, {
    senderName: 'Someone Special',
    mood: 'I feel the same way',
    message: 'You have no idea how long I waited to hear this.',
  });
});

test('validateReplyInput strips unknown mood strings safely', () => {
  const res = validateReplyInput({
    senderName: 'Sam',
    mood: 'Not a valid mood',
    message: 'Reading this made my entire week.',
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized?.mood, '');
  assert.equal(res.sanitized?.senderName, 'Sam');
});

test('parseLetterFromSearch and buildShareSearch round-trip customized fields', () => {
  const search = buildShareSearch({
    to: 'Elena',
    from: 'Marcus',
    message: 'Every single day feels brighter with you in it.',
  });
  const parsed = parseLetterFromSearch(search);
  assert.equal(parsed.to, 'Elena');
  assert.equal(parsed.from, 'Marcus');
  assert.equal(parsed.message, 'Every single day feels brighter with you in it.');
  assert.equal(parsed.headline, DEFAULT_LETTER.headline);
});

test('parseLetterFromSearch falls back to default letter for blank search', () => {
  const parsed = parseLetterFromSearch('');
  assert.equal(parsed.to, 'Penguin');
  assert.deepEqual(parsed, DEFAULT_LETTER);
});

test('resolveViewFromLocation routes cover, /love, and autostart=1 accurately', () => {
  assert.equal(resolveViewFromLocation('/', ''), 'cover');
  assert.equal(resolveViewFromLocation('/love', ''), 'letter');
  assert.equal(resolveViewFromLocation('/letter/', ''), 'letter');
  assert.equal(resolveViewFromLocation('/', '?autostart=1'), 'letter');
});

test('formatReplyTimestamp handles valid and invalid ISO dates gracefully', () => {
  assert.equal(formatReplyTimestamp('not-a-date'), 'Just now');
  const formatted = formatReplyTimestamp('2026-11-28T10:30:00.000Z');
  assert.ok(formatted.length > 0 && formatted !== 'Just now');
});

test('createFloatingHeartBurst produces upward particles with unique ids', () => {
  const burst = createFloatingHeartBurst(200, 500, 12345, 5);
  assert.equal(burst.length, 5);
  const ids = new Set(burst.map((p) => p.id));
  assert.equal(ids.size, 5);
  for (const particle of burst) {
    assert.equal(particle.originX, 200);
    assert.equal(particle.originY, 500);
    assert.ok(particle.riseY < -100);
    assert.ok(particle.sizePx >= 20);
  }
});
