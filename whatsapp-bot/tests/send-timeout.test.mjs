import test from 'node:test';
import assert from 'node:assert/strict';
import { withSendTimeout } from '../src/send-timeout.ts';

test('returns successful WhatsApp acknowledgement', async () => {
  assert.deepEqual(await withSendTimeout(Promise.resolve({ id: 'ack' }), 50), { id: 'ack' });
});

test('propagates send failure rather than reporting success', async () => {
  await assert.rejects(withSendTimeout(Promise.reject(new Error('disconnected')), 50), /disconnected/);
});

test('bounds an unresponsive send and warns against blind retry', async () => {
  const start = Date.now();
  await assert.rejects(withSendTimeout(new Promise(() => {}), 20), /delivery status unknown/);
  assert.ok(Date.now() - start < 500);
});

test('late socket rejection after timeout is handled', async () => {
  await assert.rejects(withSendTimeout(new Promise((_, reject) => {
    setTimeout(() => reject(new Error('late disconnect')), 30);
  }), 5), /timed out/);
  await new Promise(resolve => setTimeout(resolve, 50));
});
