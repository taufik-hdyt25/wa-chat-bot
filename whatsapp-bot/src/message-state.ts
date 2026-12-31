import type { PrismaClient } from '@prisma/client';
import type { WASocket, WAMessage, WAMessageKey } from '@whiskeysockets/baileys';
import { contactStorageKey, resolveContactJid } from './contact-address.js';

export function nextReceiptStatus(current: number | null, next: number): number | null {
  if (!Number.isInteger(next) || next < 0 || next > 5) return current;
  if (next === 0) return current === null || current <= 1 ? 0 : current;
  return Math.max(current ?? 0, next);
}

type Publish = (event: { type: 'chat'; contactId: number }) => void;

export class WhatsAppMessageState {
  private earlyReceipts = new Map<string, { status: number; time: number }>();
  constructor(private db: PrismaClient, private publish: Publish) {}

  outgoingData(message: WAMessage | undefined, jid: string) {
    const id = message?.key.id || null;
    const early = id ? this.earlyReceipts.get(`${resolveContactJid(jid)}|${id}`) : undefined;
    const base = typeof message?.status === 'number' ? message.status : 1;
    const status = early && Date.now() - early.time < 300000 ? nextReceiptStatus(base, early.status) : base;
    return { waMessageId: id, waJid: jid, waStatus: status, isRead: true };
  }

  async saveOutgoing(contactId: number, text: string, message: WAMessage | undefined, jid: string) {
    const data = { contactId, direction: 'outgoing', message: text, ...this.outgoingData(message, jid) };
    const saved = data.waMessageId ? await this.db.message.upsert({
      where: { contactId_waMessageId_direction: { contactId, waMessageId: data.waMessageId, direction: 'outgoing' } },
      create: data, update: { message: text, isRead: true },
    }) : await this.db.message.create({ data });
    const early = data.waMessageId ? this.earlyReceipts.get(`${resolveContactJid(jid)}|${data.waMessageId}`)?.status : undefined;
    if (early !== undefined && early > 0) await this.db.message.updateMany({
      where: { id: saved.id, OR: [{ waStatus: null }, { waStatus: { lt: early } }] }, data: { waStatus: early },
    });
    return saved;
  }

  async contactsForJid(sock: WASocket, source: string, create = false) {
    let jid = resolveContactJid(source);
    const jids = [jid];
    if (jid.endsWith('@lid')) {
      const phone = await sock.signalRepository.lidMapping.getPNForLID(jid);
      if (phone) { jid = resolveContactJid(phone); jids.push(jid); }
    }
    const keys = [...new Set(jids.flatMap(value => [value, contactStorageKey(value)]))];
    let contacts = await this.db.contact.findMany({ where: { OR: [
      { phoneNumber: { in: keys } }, { waJid: { in: jids } },
    ] } });
    if (!contacts.length && create) {
      const contact = await this.db.contact.upsert({ where: { phoneNumber: contactStorageKey(jid) },
        update: {}, create: { phoneNumber: contactStorageKey(jid), waJid: jid } });
      contacts = [contact];
    }
    return contacts;
  }

  async receipt(sock: WASocket, key: WAMessageKey, status: number) {
    if (!key.id || !key.remoteJid || !Number.isInteger(status) || status < 0 || status > 5) return;
    const contacts = await this.contactsForJid(sock, key.remoteJid);
    const addresses = new Set([resolveContactJid(key.remoteJid), ...contacts.map(contact => resolveContactJid(contact.waJid || contact.phoneNumber))]);
    if (key.fromMe === true) for (const address of addresses) {
      const cacheKey = `${address}|${key.id}`;
      const previous = this.earlyReceipts.get(cacheKey)?.status ?? null;
      this.earlyReceipts.set(cacheKey, { status: nextReceiptStatus(previous, status)!, time: Date.now() });
    }
    while (this.earlyReceipts.size > 1024) this.earlyReceipts.delete(this.earlyReceipts.keys().next().value!);
    for (const contact of contacts) {
      const rows = await this.db.message.findMany({ where: { contactId: contact.id, waMessageId: key.id,
        ...(typeof key.fromMe === 'boolean' ? { direction: key.fromMe ? 'outgoing' : 'incoming' } : {}) } });
      let changed = false;
      for (const row of rows) {
        const next = nextReceiptStatus(row.waStatus, status);
        const incomingRead = row.direction === 'incoming' && status >= 4;
        if (next !== row.waStatus || (incomingRead && !row.isRead)) {
          await this.db.message.update({ where: { id: row.id }, data: { waStatus: next, ...(incomingRead ? { isRead: true } : {}) } });
          changed = true;
        }
      }
      if (changed) this.publish({ type: 'chat', contactId: contact.id });
    }
  }

  async chatUnread(sock: WASocket, chat: { id?: string | null; unreadCount?: number | null }, snapshot = false) {
    if (!chat.id || typeof chat.unreadCount !== 'number' || !Number.isSafeInteger(chat.unreadCount)) return;
    const value = chat.unreadCount;
    const contacts = await this.contactsForJid(sock, chat.id, value !== 0);
    for (const contact of contacts) {
      await this.db.$transaction(async tx => {
        if (value === 0) {
          await tx.message.updateMany({ where: { contactId: contact.id, direction: 'incoming' }, data: { isRead: true } });
        }
        await tx.contact.update({ where: { id: contact.id }, data: value < 0 ? { waMarkedUnread: true } : {
          unreadCount: snapshot || value === 0 ? value : { increment: value }, waMarkedUnread: false,
        } });
      });
      this.publish({ type: 'chat', contactId: contact.id });
    }
  }

  bind(sock: WASocket, isCurrent: () => boolean) {
    let queue = Promise.resolve();
    const enqueue = (task: () => Promise<void>) => {
      queue = queue.then(async () => { if (isCurrent()) await task(); }).catch(error => {
        console.error('[WhatsApp state] Event failed:', error instanceof Error ? error.message : 'unknown');
      });
    };
    sock.ev.on('messages.update', updates => enqueue(async () => {
      for (const { key, update } of updates) if (typeof update.status === 'number') await this.receipt(sock, key, update.status);
    }));
    sock.ev.on('message-receipt.update', updates => enqueue(async () => {
      for (const { key, receipt } of updates) {
        // A receipt from one group participant does not mean the entire group read it.
        if (!key.fromMe || key.remoteJid?.endsWith('@g.us')) continue;
        const status = receipt.playedTimestamp ? 5 : receipt.readTimestamp ? 4 : receipt.receiptTimestamp ? 3 : null;
        if (status !== null) await this.receipt(sock, key, status);
      }
    }));
    sock.ev.on('chats.update', chats => enqueue(async () => {
      for (const chat of chats) await this.chatUnread(sock, chat);
    }));
    sock.ev.on('chats.upsert', chats => enqueue(async () => {
      for (const chat of chats) await this.chatUnread(sock, chat, true);
    }));
    sock.ev.on('messaging-history.set', ({ chats }) => enqueue(async () => {
      for (const chat of chats || []) await this.chatUnread(sock, chat, true);
    }));
  }
}
