import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChatPhone, insertEmoji } from '../src/lib/chat-composer.ts';

test('new chat normalizes local and international phone numbers', () => {
  for (const number of ['081234567890', '+62 812-3456-7890', '6281234567890', '(+62) 81234567890']) {
    assert.equal(normalizeChatPhone(number), '6281234567890');
  }
});

test('new chat rejects missing, malformed and oversized numbers', () => {
  for (const number of [null, {}, '', '123', '0', '1'.repeat(16), '<script>', '6281234567890@s.whatsapp.net', '123abc456789']) {
    assert.throws(() => normalizeChatPhone(number));
  }
});

test('emoji is inserted at caret without losing multiline text', () => {
  assert.deepEqual(insertEmoji('Halo\nBos', '😀', 5, 5), { text: 'Halo\n😀Bos', caret: 7 });
  assert.deepEqual(insertEmoji('Halo Bos', '👍', 5, 8), { text: 'Halo 👍', caret: 7 });
});

test('emoji handles selection boundaries and message length limit', () => {
  assert.deepEqual(insertEmoji('a', '😀', 50, 50), { text: 'a😀', caret: 3 });
  assert.deepEqual(insertEmoji('a', '😀', -1, 0), { text: '😀a', caret: 2 });
  const full = 'x'.repeat(10000);
  assert.equal(insertEmoji(full, '😀', 10000, 10000).text, full);
});
