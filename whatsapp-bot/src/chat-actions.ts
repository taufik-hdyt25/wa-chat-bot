import type { Express } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { WASocket } from '@whiskeysockets/baileys';
import { resolveContactJid } from './contact-address.js';
import { withSendTimeout } from './send-timeout.js';

export function registerChatActions(app: Express, db: PrismaClient,
  socket: () => WASocket | null, publish: (event: { type: 'chat'; contactId: number } | { type: 'reset' }) => void,
  secret: string) {
  app.use('/dashboard/chats', (req, res, next) => {
    if (!secret || req.headers['x-dashboard-key'] !== secret) return res.status(401).json({ error: 'Unauthorized' });
    next();
  });

  app.post('/dashboard/chats/config-refresh', (_req, res) => {
    publish({ type: 'reset' });
    return res.json({ success: true });
  });

  app.post('/dashboard/chats/:id/auto-reply', async (req, res) => {
    const id = Number(req.params.id);
    const enabled = req.body?.enabled;
    if (!Number.isSafeInteger(id) || id <= 0 || typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'Invalid contact or enabled value' });
    }
    try {
      const found = await db.contact.findUnique({ where: { id }, select: { id: true } });
      if (!found) return res.status(404).json({ error: 'Contact not found' });
      await db.contact.update({ where: { id }, data: { aiMode: enabled ? 'auto_reply' : 'manual', autoReplyOptIn: enabled } });
      publish({ type: 'chat', contactId: id });
      return res.json({ success: true, enabled });
    } catch { return res.status(500).json({ error: 'Pengaturan Auto Reply belum tersimpan.' }); }
  });

  app.delete('/dashboard/chats/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid contact ID' });
    try {
      if (!await db.contact.findUnique({ where: { id }, select: { id: true } })) return res.status(404).json({ error: 'Contact not found' });
      await db.$transaction([
        db.aIDraft.deleteMany({ where: { OR: [{ contactId: id }, { incomingMessage: { contactId: id } }] } }),
        db.message.deleteMany({ where: { contactId: id } }),
        db.conversation.deleteMany({ where: { contactId: id } }),
      ]);
      publish({ type: 'chat', contactId: id });
      return res.json({ success: true });
    } catch { return res.status(500).json({ error: 'Riwayat chat belum berhasil dihapus.' }); }
  });

  app.post('/dashboard/chats/:id/read', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid contact ID' });
    const sock = socket();
    if (!sock) return res.status(503).json({ error: 'WhatsApp belum terhubung; status belum diubah.' });
    try {
      const contact = await db.contact.findUnique({ where: { id } });
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const latest = await db.message.findFirst({ where: { contactId: id }, orderBy: { id: 'desc' } });
      if (!latest) return res.status(409).json({ error: 'Belum ada pesan WhatsApp yang bisa disinkronkan.' });
      const pending = await db.message.findMany({
        where: { contactId: id, direction: 'incoming', isRead: false, waMessageId: { not: null }, id: { lte: latest.id } },
        orderBy: { id: 'desc' }, take: 1000,
      });
      const anchor = pending[0] || await db.message.findFirst({
        where: { contactId: id, waMessageId: { not: null }, id: { lte: latest.id } }, orderBy: { id: 'desc' },
      });
      if (!anchor) return res.status(409).json({ error: 'Pesan lama belum memiliki ID WhatsApp; tunggu sinkronisasi pesan baru.' });
      const jid = resolveContactJid(contact.waJid || anchor.waJid || contact.phoneNumber);
      const key = (message: typeof anchor) => ({
        remoteJid: message!.waJid || jid, id: message!.waMessageId!,
        fromMe: message!.direction === 'outgoing', participant: message!.waParticipant || undefined,
      });
      await withSendTimeout((async () => {
        // Baileys respects WhatsApp read-receipt privacy settings (read vs read-self).
        if (pending.length) await sock.readMessages(pending.map(key));
        await sock.chatModify({ markRead: true, lastMessages: [{ key: key(anchor),
          messageTimestamp: Math.floor(anchor.timestamp.getTime() / 1000) }] }, jid);
      })());
      await db.$transaction(async tx => {
        await tx.message.updateMany({ where: { contactId: id, direction: 'incoming', id: { lte: latest.id } }, data: { isRead: true } });
        const current = await tx.contact.findUniqueOrThrow({ where: { id } });
        const newerUnread = await tx.message.count({ where: { contactId: id, direction: 'incoming', isRead: false, id: { gt: latest.id } } });
        await tx.contact.update({ where: { id }, data: {
          unreadCount: Math.max(0, newerUnread, current.unreadCount - contact.unreadCount), waMarkedUnread: false,
        } });
      });
      publish({ type: 'chat', contactId: id });
      return res.json({ success: true });
    } catch { return res.status(502).json({ error: 'Status baca belum tersinkron ke WhatsApp. Coba kembali saat koneksi stabil.' }); }
  });
}
