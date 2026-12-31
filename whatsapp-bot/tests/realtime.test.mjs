import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { attachRealtime, verifyTicket } from '../src/realtime.ts';

const secret = 'test-only-signing-key';
function ticket(contactId = 66, exp = Math.floor(Date.now() / 1000) + 60, key = secret, scope) {
  const body = Buffer.from(JSON.stringify({ contactId, exp, ...(scope ? { scope } : {}) })).toString('base64url');
  return `${body}.${createHmac('sha256', key).update(body).digest('base64url')}`;
}

test('tickets require valid signature, scope and short expiry', () => {
  assert.equal(verifyTicket(ticket(), secret), 66);
  assert.equal(verifyTicket(ticket(0, undefined, secret, 'inbox'), secret), 0);
  for (const value of [ticket(-1), ticket('66'), ticket(0), ticket(66, 1), ticket(66, Math.floor(Date.now()/1000)+120), ticket(66, undefined, 'wrong'), '', 'x.y', `x.${'é'.repeat(43)}`, `${ticket()}.extra`]) {
    assert.equal(verifyTicket(value, secret), null);
  }
  assert.equal(verifyTicket(ticket(), ''), null);
});

async function fixture(t, getConnection) {
  const server = createServer();
  const realtime = attachRealtime(server, secret, getConnection);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const host = `127.0.0.1:${server.address().port}`;
  t.after(async () => { realtime.close(); await new Promise(resolve => server.close(resolve)); });
  return { realtime, host };
}

async function connect(host, contactId) {
  const ws = new WebSocket(`ws://${host}/ws/contacts`, ['wa-contact-v1', `ticket.${ticket(contactId, undefined, secret, contactId === 0 ? 'inbox' : undefined)}`], { origin: `http://${host}` });
  const [ready] = await once(ws, 'message');
  assert.equal(JSON.parse(ready.toString()).type, 'ready');
  return ws;
}

test('push is contact-scoped; reset reaches all connected contacts', async t => {
  const { realtime, host } = await fixture(t);
  const a = await connect(host, 66);
  const b = await connect(host, 67);
  const inbox = await connect(host, 0);
  const otherMessages = [];
  b.on('message', data => otherMessages.push(JSON.parse(data.toString())));
  const incoming = once(a, 'message');
  const inboxEvent = once(inbox, 'message');
  realtime.publish({ type: 'message', contactId: 66, id: 123, direction: 'incoming' });
  assert.deepEqual(JSON.parse((await incoming)[0].toString()), { type: 'message', contactId: 66, id: 123, direction: 'incoming' });
  assert.equal(JSON.parse((await inboxEvent)[0].toString()).contactId, 66);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(otherMessages.length, 0);
  const changed = once(a, 'message');
  const changedInbox = once(inbox, 'message');
  realtime.publish({ type: 'chat', contactId: 66 });
  assert.deepEqual(JSON.parse((await changed)[0].toString()), { type: 'chat', contactId: 66 });
  assert.equal(JSON.parse((await changedInbox)[0].toString()).type, 'chat');
  const resetA = once(a, 'message');
  const resetB = once(b, 'message');
  realtime.publish({ type: 'reset' });
  assert.equal(JSON.parse((await resetA)[0].toString()).type, 'reset');
  assert.equal(JSON.parse((await resetB)[0].toString()).type, 'reset');
});

test('unauthenticated and cross-origin handshakes are rejected', async t => {
  const { host } = await fixture(t);
  for (const [protocols, origin, expected] of [
    [['wa-contact-v1'], `http://${host}`, 401],
    [['wa-contact-v1', `ticket.${ticket()}`], 'https://attacker.invalid', 403],
    [['wa-contact-v1', `ticket.${ticket(66, 1)}`], `http://${host}`, 401],
  ]) {
    const status = await new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://${host}/ws/contacts`, protocols, { origin });
      ws.on('unexpected-response', (_, response) => { response.resume(); ws.terminate(); resolve(response.statusCode); });
      ws.on('error', () => {});
      ws.on('open', () => { ws.terminate(); reject(new Error('Unauthorized connection accepted')); });
    });
    assert.equal(status, expected);
  }
});

test('browser cannot publish arbitrary events through read-only sockets', async t => {
  const { host } = await fixture(t);
  const ws = await connect(host, 66);
  const closed = once(ws, 'close');
  ws.send('injected event');
  assert.equal((await closed)[0], 1008);
});
