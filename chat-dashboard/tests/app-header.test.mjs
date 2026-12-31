import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const route of ['page.tsx', 'contacts/page.tsx', 'contacts/[id]/page.tsx', 'contacts/broadcast/page.tsx', 'logs/page.tsx', 'settings/page.tsx']) {
  test(`${route} uses the shared header without its own header markup`, () => {
    const source = readFileSync(new URL(`../src/app/${route}`, import.meta.url), 'utf8');
    assert.match(source, /import AppHeader from ['"]@\/components\/AppHeader['"]/);
    assert.equal((source.match(/<AppHeader\b/g) || []).length, 1);
    assert.doesNotMatch(source, /<header\b/);
  });
}

test('shared header owns one consistent-height header and the common menu', () => {
  const source = readFileSync(new URL('../src/components/AppHeader.tsx', import.meta.url), 'utf8');
  assert.equal((source.match(/<header\b/g) || []).length, 1);
  assert.match(source, /h-\[72px\]/);
  assert.match(source, /<HeaderNavigation/);
});
