import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveContactJid, contactStorageKey } from '../src/contact-address.ts';

const phone = '6281234567890';

test('full personal JID is not mistaken for a group or given a second suffix', () => {
  const stored = `${phone}@s.whatsapp.net`;
  // Regression: old length heuristic produced <phone>@s.whatsapp.net@g.us.
  assert.ok(stored.length > 15);
  assert.equal(resolveContactJid(stored), stored);
  assert.equal(resolveContactJid(stored).split('@').length, 2);
});

test('bare and full personal addresses resolve to the same destination', () => {
  for (const input of [phone, `+${phone}`, ` ${phone}@s.whatsapp.net `, `${phone}:12@s.whatsapp.net`, `${phone}@c.us`]) {
    assert.equal(resolveContactJid(input), `${phone}@s.whatsapp.net`);
  }
});

test('explicit group and LID address types are preserved', () => {
  for (const input of ['123456789012345678@g.us', '123456-789012@g.us', '123456789012345@lid']) {
    assert.equal(resolveContactJid(input), input);
  }
  assert.equal(resolveContactJid('123456-789012'), '123456-789012@g.us');
  assert.equal(resolveContactJid('123456789012345:2@lid'), '123456789012345@lid');
});

test('sync stores full and device phone JIDs using a canonical phone key', () => {
  for (const input of [phone, `${phone}@s.whatsapp.net`, `${phone}:12@s.whatsapp.net`]) {
    assert.equal(contactStorageKey(input), phone);
  }
  assert.equal(contactStorageKey('123456789012345@lid'), '123456789012345@lid');
});

test('malformed, broadcast, unknown and ambiguous addresses cannot reach sendMessage', () => {
  for (const input of ['', 'status@broadcast', `${phone}@s.whatsapp.net@g.us`, '1@evil.invalid', '<xml>', '123', '123456789012345678', '123@lid@g.us']) {
    assert.throws(() => resolveContactJid(input));
  }
});
