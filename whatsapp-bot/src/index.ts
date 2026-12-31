import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestWaWebVersion,
  fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import * as dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import qrcode from "qrcode-terminal";
import { generateAIReply } from "./ai.js";
import express from "express";
import cors from "cors";
import fs from "node:fs";
import { withSendTimeout } from "./send-timeout.js";
import { attachRealtime } from "./realtime.js";
import { resolveContactJid, contactStorageKey } from "./contact-address.js";
import { WhatsAppMessageState } from './message-state.js';
import { registerChatActions } from './chat-actions.js';
import { normalizeAiConfig, canAutoReply, type AiConfig } from './ai-policy.js';

dotenv.config();

const prisma = new PrismaClient();
const messageState = new WhatsAppMessageState(prisma, event => realtime.publish(event));

let currentQR: string | null = null;
let isConnected = false;
let globalSock: any = null;
let syncContactsNow: (() => Promise<void>) | null = null;

let reconnectTimer: NodeJS.Timeout | null = null;
let connecting = false;

async function resolveWaVersion(): Promise<[number, number, number] | undefined> {
  try {
    const { version } = await fetchLatestWaWebVersion({});
    console.log("Using WA Web version:", version);
    return version;
  } catch (err: any) {
    console.warn("fetchLatestWaWebVersion failed, falling back:", err?.message || err);
  }
  try {
    const { version } = await fetchLatestBaileysVersion();
    console.log("Using Baileys latest version:", version);
    return version;
  } catch (err: any) {
    console.warn("fetchLatestBaileysVersion failed, using default:", err?.message || err);
  }
  return undefined;
}

async function connectToWhatsApp() {
  if (connecting) return;
  connecting = true;
  try {
    await createWhatsAppConnection();
  } catch (error) {
    console.error("Failed to initialize WhatsApp connection:", error);
    if (!reconnectTimer) reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      void connectToWhatsApp();
    }, 5000);
  } finally {
    connecting = false;
  }
}

async function createWhatsAppConnection() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const previousSocket = globalSock;
  globalSock = null;
  isConnected = false;
  syncContactsNow = null;
  realtime.publish({ type: 'connection', connected: false, qr: currentQR });
  previousSocket?.end(new Error("Replacing previous socket"));

  const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");
  const version = await resolveWaVersion();

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    auth: state,
    browser: ["TH Bot", "Chrome", "1.0.0"],
    defaultQueryTimeoutMs: 15000,
  });
  
  globalSock = sock;
  messageState.bind(sock, () => globalSock === sock);

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    if (globalSock !== sock) return;
    const { connection, lastDisconnect, qr } = update;

    // Jika ada QR Code baru dari Baileys, print ke terminal
    if (qr) {
      qrcode.generate(qr, { small: true });
      currentQR = qr;
      realtime.publish({ type: 'connection', connected: false, qr });
    }

    if (connection === "close") {
      isConnected = false;
      currentQR = null;
      realtime.publish({ type: 'connection', connected: false, qr: null });
      const disconnectCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const shouldReconnect = disconnectCode !== DisconnectReason.loggedOut
        && disconnectCode !== DisconnectReason.connectionReplaced;
      console.log(
        "connection closed due to ",
        lastDisconnect?.error,
        ", reconnecting ",
        shouldReconnect,
      );

      if (shouldReconnect) {
        if (!reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connectToWhatsApp();
          }, 3000);
        }
      } else if (disconnectCode === DisconnectReason.connectionReplaced) {
        // Do not fight another session in an endless reconnect loop or delete credentials.
        console.error("WhatsApp session replaced. Automatic reconnect stopped; restart after resolving the competing session.");
      } else {
        // If logged out, delete session and restart
        console.log("Session invalid or logged out. Resetting...");
        isConnected = false;
        currentQR = null;
        
        setTimeout(() => {
          import("fs").then(fs => {
            import("path").then(path => {
              try {
                const files = fs.readdirSync("auth_info_baileys");
                for (const file of files) {
                  fs.rmSync(path.join("auth_info_baileys", file), { recursive: true, force: true });
                }
              } catch (e: any) {
                console.error("Gagal menghapus isi auth_info_baileys, akan dicoba kembali. Error:", e.message);
              }
              connectToWhatsApp();
            });
          });
        }, 2000); // Beri jeda 2 detik agar file dilepas oleh sistem
      }
    } else if (connection === "open") {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = null;
      isConnected = true;
      currentQR = null;
      realtime.publish({ type: 'connection', connected: true, qr: null });
      console.log("opened connection; requesting WhatsApp contact sync...");
      try {
        await syncContactsNow?.();
      } catch (error) {
        console.error("Gagal memulai sinkronisasi kontak setelah connect:", error);
      }
    }
  });

  sock.ev.on("messages.upsert", async (m) => {
    if (m.type === "notify") {
      for (const msg of m.messages) {
        const remoteJid = msg.key.remoteJid;
        console.log(`[DEBUG] Menerima pesan dari JID: ${remoteJid}, Participant: ${msg.key.participant || 'N/A'}`);
        
        const userStyle = await prisma.userStyle.findFirst();
        const respondToGroups = userStyle?.respondToGroups || false;

        // Abaikan status update. Hanya proses group chat jika respondToGroups aktif.
        if (!remoteJid || remoteJid.includes('status@broadcast')) continue;
        if (remoteJid.endsWith('@g.us') && !respondToGroups) continue;

        const isFromMe = msg.key.fromMe || false;
        
        // Ambil teks dari berbagai kemungkinan format pesan WA (biasa, reply, ephemeral)
        const messageText = 
          msg.message?.conversation || 
          msg.message?.extendedTextMessage?.text ||
          msg.message?.ephemeralMessage?.message?.conversation ||
          msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text;

        if (messageText) {
          console.log(`[Message] ${remoteJid} (fromMe: ${isFromMe}): ${messageText}`);

          // WhatsApp kini dapat mengirim chat pribadi memakai LID. Gunakan alternate JID
          // atau mapping Baileys ke nomor telepon agar konfigurasi kontak terpilih tetap cocok.
          let resolvedRemoteJid = remoteJid;
          let phoneNumber = remoteJid.split('@')[0].split(':')[0];

          if (!remoteJid.endsWith('@g.us') && remoteJid.endsWith('@lid')) {
            const alternateJid = msg.key.remoteJidAlt;
            if (alternateJid?.endsWith('@s.whatsapp.net')) {
              resolvedRemoteJid = alternateJid;
            } else {
              try {
                const mappedPhoneJid = await sock.signalRepository.lidMapping.getPNForLID(remoteJid);
                if (mappedPhoneJid) resolvedRemoteJid = mappedPhoneJid;
              } catch (error) {
                console.warn(`[LID] Gagal memetakan ${remoteJid} ke nomor telepon:`, error);
              }
            }

            phoneNumber = resolvedRemoteJid.split('@')[0].split(':')[0];
            console.log(`[LID] ${remoteJid} dipetakan ke ${resolvedRemoteJid} (nomor ${phoneNumber})`);
          }

          try {
            phoneNumber = contactStorageKey(resolvedRemoteJid);
            const pushName = msg.pushName || null;

            let contact = await prisma.contact.findUnique({ where: { phoneNumber } });

            // Jika masih belum ada, buat baru
            if (!contact) {
              contact = await prisma.contact.upsert({
                where: { phoneNumber },
                update: { waJid: resolvedRemoteJid, ...(!isFromMe && pushName ? { name: pushName } : {}) },
                create: {
                  phoneNumber,
                  waJid: resolvedRemoteJid,
                  name: !isFromMe ? pushName : null
                }
              });
            } else {
              // Update nama jika ada perubahan
              if (pushName && !isFromMe && contact.name !== pushName) {
                contact = await prisma.contact.update({
                  where: { id: contact.id },
                  data: { name: pushName }
                });
              }
            }

            contact = await prisma.contact.update({ where: { id: contact.id }, data: { waJid: resolvedRemoteJid } });
            // Ambil dan update foto profil secara background agar tidak memblokir antrean pesan
            sock.profilePictureUrl(msg.key.remoteJid!, 'image').then(async (url) => {
              if (url && url !== contact.profilePictureUrl) {
                await prisma.contact.update({
                  where: { id: contact.id },
                  data: { profilePictureUrl: url }
                });
              }
            }).catch(() => {
              // Abaikan jika kontak menyembunyikan foto profilnya
            });

            // Deduplicate reconnect/device echoes using the real WhatsApp message key.
            if (msg.key.id && await prisma.message.findUnique({ where: {
              contactId_waMessageId_direction: { contactId: contact.id, waMessageId: msg.key.id, direction: isFromMe ? 'outgoing' : 'incoming' },
            } })) continue;
            const savedMessage = await prisma.message.create({
              data: {
                contactId: contact.id,
                direction: isFromMe ? "outgoing" : "incoming",
                message: messageText,
                waMessageId: msg.key.id || null,
                waJid: remoteJid,
                waParticipant: msg.key.participant || null,
                waStatus: typeof msg.status === 'number' ? msg.status : null,
                isRead: isFromMe || (typeof msg.status === 'number' && msg.status >= 4),
              },
            });

            realtime.publish({ type: 'message', contactId: contact.id, id: savedMessage.id, direction: savedMessage.direction });
            console.log(`Pesan disimpan ke DB dengan ID: ${savedMessage.id}`);

            // 3. Jika pesan masuk dan diizinkan, TH Bot membalas otomatis
            const aiConfig = readAiConfig();
            const contactAllowed = aiConfig.autoReplyScope === "all"
              || aiConfig.autoReplyContactIds.includes(contact.id);

            if (!isFromMe && aiConfig.autoReplyEnabled && !contactAllowed) {
              console.log(`[Auto reply skipped] Kontak ${contact.name || contact.phoneNumber} (ID ${contact.id}) tidak termasuk kontak terpilih.`);
            }

            if (!isFromMe && canAutoReply(aiConfig, contact.id, contact.aiMode)) {
              if (contact.aiMode === "suggest_reply" || contact.aiMode === "auto_reply") {
                console.log(`Auto reply ke ${contact.phoneNumber}...`);
                const startTime = Date.now();

                // Ambil konfigurasi gaya dan delay terbaru dari database
                const currentStyle = await prisma.userStyle.findFirst();
                const minDelay = currentStyle?.replyDelayMin ?? 3;
                const maxDelay = currentStyle?.replyDelayMax ?? 8;
                const typingDelayBefore = currentStyle?.typingDelayBefore ?? 2;
                const shouldSimulateTyping = currentStyle?.simulateTyping ?? true;

                // Hitung total target delay secara acak di antara minDelay & maxDelay
                const lowerSec = Math.max(0, Math.min(minDelay, maxDelay));
                const upperSec = Math.max(lowerSec, Math.max(minDelay, maxDelay));
                const randomTargetSec = lowerSec + Math.random() * (upperSec - lowerSec);
                const targetMs = randomTargetSec * 1000;

                // Tentukan jeda membaca/diam sebelum status "sedang mengetik..." muncul
                let readDelayMs = 0;
                if (targetMs > 0 && typingDelayBefore > 0) {
                  // Berikan sedikit variasi acak pada jeda membaca (+- 0.3 detik)
                  const jitter = (Math.random() - 0.5) * 600;
                  const calculatedReadMs = (typingDelayBefore * 1000) + jitter;
                  // Batasi jeda baca maksimal 60% dari total delay agar masih ada waktu mengetik
                  readDelayMs = Math.max(500, Math.min(calculatedReadMs, targetMs * 0.6));
                }

                // Jalankan pembuatan draft AI secara paralel
                const draftPromise = generateAIReply(prisma, savedMessage.id, contact.id, messageText);

                // Tahap 1: Waktu membaca / jeda diam (status tidak langsung mengetik)
                if (readDelayMs > 0) {
                  console.log(`[Human Delay] Jeda membaca/mikir ${(readDelayMs / 1000).toFixed(1)} detik sebelum status mengetik...`);
                  await new Promise((r) => setTimeout(r, readDelayMs));
                }

                // Tahap 2: Tampilkan indikator "sedang mengetik..." setelah jeda baca
                if (shouldSimulateTyping) {
                  try {
                    await sock.sendPresenceUpdate('composing', remoteJid);
                    console.log(`[Presence] Menampilkan status 'Sedang mengetik...' ke ${contact.phoneNumber}`);
                  } catch (e) {
                    console.error("Gagal mengirim presence composing:", e);
                  }
                }

                const draft = await draftPromise;
                if (draft) {
                  {
                    // Tahap 3: Hitung sisa durasi mengetik hingga target total delay terpenuhi
                    const elapsedMs = Date.now() - startTime;
                    const remainingDelayMs = Math.max(0, targetMs - elapsedMs);

                    if (remainingDelayMs > 0) {
                      console.log(`[Human Delay] Sedang mengetik... sisa durasi ${(remainingDelayMs / 1000).toFixed(1)} detik sebelum kirim`);
                      await new Promise((r) => setTimeout(r, remainingDelayMs));
                    }

                    // Re-check the master switch, target, and contact after asynchronous draft/delay work.
                    const latestContact = await prisma.contact.findUnique({ where: { id: contact.id } });
                    const messageStillExists = await prisma.message.count({ where: { id: savedMessage.id } });
                    if (!latestContact || !messageStillExists || !canAutoReply(readAiConfig(), contact.id, latestContact.aiMode)) {
                      await sock.sendPresenceUpdate('paused', remoteJid).catch(() => {});
                      continue;
                    }
                    const sentReply = await sock.sendMessage(resolvedRemoteJid, { text: draft });

                    if (shouldSimulateTyping) {
                      try {
                        await sock.sendPresenceUpdate('paused', remoteJid);
                      } catch (e) {}
                    }
                    
                    // Simpan pesan TH Bot ke database agar muncul di history
                    const replyMessage = await messageState.saveOutgoing(contact.id, draft, sentReply, resolvedRemoteJid);
                    realtime.publish({ type: 'message', contactId: contact.id, id: replyMessage.id, direction: 'outgoing' });
                  }
                } else {
                  if (shouldSimulateTyping) {
                    try {
                      await sock.sendPresenceUpdate('paused', remoteJid);
                    } catch (e) {}
                  }
                }
              }
            }
          } catch (error) {
            console.error("Database error:", error);
          }
        }
      }
    }
  });

  const syncContactsToDatabase = async (contacts: Array<{ id?: string; phoneNumber?: string; name?: string; notify?: string; verifiedName?: string; imgUrl?: string | null }>) => {
    let syncedCount = 0;

    for (const contact of contacts) {
      const rawPhoneNumber = contact.phoneNumber || (contact.id?.endsWith('@s.whatsapp.net') ? contact.id : null);
      if (!rawPhoneNumber) continue;

      const name = contact.name || contact.notify || contact.verifiedName || null;
      const profilePictureUrl = contact.imgUrl && contact.imgUrl !== 'changed' ? contact.imgUrl : undefined;

      try {
        const phoneNumber = contactStorageKey(rawPhoneNumber);
        await prisma.contact.upsert({
          where: { phoneNumber },
          update: {
            ...(name ? { name } : {}),
            ...(profilePictureUrl ? { profilePictureUrl } : {}),
          },
          create: {
            phoneNumber,
            name,
            ...(profilePictureUrl ? { profilePictureUrl } : {}),
          },
        });
        syncedCount++;
      } catch (error) {
        console.warn('[Contact sync] Gagal memvalidasi atau menyimpan kontak:', error);
      }
    }

    return syncedCount;
  };

  sock.ev.on("contacts.upsert", async (contacts) => {
    console.log(`Menerima ${contacts.length} kontak dari sinkronisasi WhatsApp...`);
    const syncedCount = await syncContactsToDatabase(contacts);
    console.log(`Sinkronisasi ${syncedCount} kontak selesai.`);
  });

  sock.ev.on("contacts.update", async (contacts) => {
    const syncedCount = await syncContactsToDatabase(contacts);
    if (syncedCount > 0) console.log(`Memperbarui ${syncedCount} kontak WhatsApp.`);
  });

  sock.ev.on("messaging-history.set", async ({ contacts }) => {
    if (contacts?.length) {
      const syncedCount = await syncContactsToDatabase(contacts);
      console.log(`Sinkronisasi history WhatsApp menyimpan ${syncedCount} kontak.`);
    }
  });

  syncContactsNow = async () => {
    if (!isConnected) throw new Error("WhatsApp belum terhubung");
    console.log("Sinkronisasi kontak manual dimulai...");
    await sock.resyncAppState(["regular_high", "regular_low"], false);
    console.log("Permintaan sinkronisasi kontak manual selesai dikirim ke WhatsApp.");
  };
}

// Setup Express server for API integrations (like broadcast)
const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
registerChatActions(app, prisma, () => isConnected ? globalSock : null,
  event => realtime.publish(event), process.env.REALTIME_SECRET || '');

app.post('/broadcast', async (req, res) => {
  try {
    const { message, contactIds, media } = req.body;
    if (!message && !media) {
      return res.status(400).json({ error: "Message or media is required" });
    }

    if (contactIds !== undefined && (!Array.isArray(contactIds) || contactIds.length === 0
      || contactIds.some((id: unknown) => !Number.isSafeInteger(id) || Number(id) <= 0))) {
      return res.status(400).json({ error: "contactIds must contain positive integer IDs" });
    }
    if (message !== undefined && typeof message !== "string") {
      return res.status(400).json({ error: "message must be a string" });
    }
    if (media && (typeof media.data !== "string" || typeof media.mimetype !== "string")) {
      return res.status(400).json({ error: "Invalid media payload" });
    }
    if (!globalSock || !isConnected) {
      return res.status(503).json({ error: "WhatsApp belum terhubung. Periksa koneksi di dashboard." });
    }
    const sendingSocket = globalSock;

    let targetContacts: any[] = [];
    if (contactIds && contactIds.length > 0) {
      targetContacts = await prisma.contact.findMany({
        where: { id: { in: contactIds } }
      });
    } else {
      // Jika tidak ada ID yang dipilih, kirim ke semua kontak
      targetContacts = await prisma.contact.findMany();
    }

    if (targetContacts.length === 0) return res.status(404).json({ error: "Kontak tidak ditemukan" });
    let sentCount = 0;
    let failedCount = 0;
    for (const contact of targetContacts) {
      if (globalSock !== sendingSocket || !isConnected) {
        failedCount += targetContacts.length - sentCount - failedCount;
        break;
      }
      try {
        const remoteJid = resolveContactJid(contact.waJid || contact.phoneNumber);
        let sentMessage;
        if (media && media.data) {
          const buffer = Buffer.from(media.data, 'base64');
          if (media.mimetype.startsWith('image/')) {
            sentMessage = await withSendTimeout(sendingSocket.sendMessage(remoteJid, { image: buffer, caption: message || "" }));
          } else if (media.mimetype.startsWith('video/')) {
            sentMessage = await withSendTimeout(sendingSocket.sendMessage(remoteJid, { video: buffer, caption: message || "" }));
          } else {
            sentMessage = await withSendTimeout(sendingSocket.sendMessage(remoteJid, { document: buffer, mimetype: media.mimetype, fileName: media.fileName, caption: message || "" }));
          }
        } else {
          sentMessage = await withSendTimeout(sendingSocket.sendMessage(remoteJid, { text: message }));
        }
        
        // Simpan pesan ke history
        const broadcastMessage = await messageState.saveOutgoing(contact.id,
          message || `[Media sent: ${media.fileName || 'file'}]`, sentMessage, remoteJid);
        realtime.publish({ type: 'message', contactId: contact.id, id: broadcastMessage.id, direction: 'outgoing' });
        sentCount++;
        // Delay sedikit agar tidak di-banned spam oleh WhatsApp
        await new Promise(r => setTimeout(r, 1000));
      } catch (e) {
        failedCount++;
        console.error(`Failed to broadcast to contact ID ${contact.id}:`, e);
      }
    }

    if (failedCount > 0) {
      return res.status(502).json({ success: false, sentCount, failedCount, totalTargets: targetContacts.length,
        error: "Pengiriman gagal atau statusnya belum pasti. Periksa koneksi dan riwayat sebelum mencoba lagi." });
    }
    res.json({ success: true, sentCount, totalTargets: targetContacts.length });
  } catch (error: any) {
    console.error("Broadcast Error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});


app.post('/send', async (req, res) => {
  try {
    const expectedKey = process.env.WA_BOT_SECRET;
    const providedKey = req.headers['x-api-key'];
    if (!expectedKey || providedKey !== expectedKey) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const { phone, message } = req.body || {};
    const digits = String(phone || "").replace(/D/g, "");
    if (!digits || !message) {
      return res.status(400).json({ error: "phone and message are required" });
    }
    if (!globalSock || !isConnected) {
      return res.status(503).json({ error: "WhatsApp not connected" });
    }
    const normalized = digits.startsWith("0") ? "62" + digits.slice(1) : digits;
    const jid = normalized + "@s.whatsapp.net";
    await globalSock.sendMessage(jid, { text: String(message) });
    return res.json({ success: true, to: normalized });
  } catch (err: any) {
    console.error("Error in /send:", err);
    return res.status(500).json({ error: err?.message || "Failed to send" });
  }
});


app.get('/ai-config', (req, res) => {
  const expectedKey = process.env.WA_BOT_SECRET;
  const providedKey = req.headers['x-api-key'];
  if (!expectedKey || providedKey !== expectedKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return res.json(readAiConfig());
});

app.post('/ai-config', (req, res) => {
  const expectedKey = process.env.WA_BOT_SECRET;
  const providedKey = req.headers['x-api-key'];
  if (!expectedKey || providedKey !== expectedKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const { autoReplyEnabled, autoReplyScope, autoReplyContactIds } = req.body || {};
  if (typeof autoReplyEnabled !== "boolean") {
    return res.status(400).json({ error: "autoReplyEnabled boolean is required" });
  }
  if (autoReplyScope !== undefined && autoReplyScope !== "all" && autoReplyScope !== "selected") {
    return res.status(400).json({ error: "autoReplyScope must be all or selected" });
  }
  if (autoReplyContactIds !== undefined && (!Array.isArray(autoReplyContactIds) || autoReplyContactIds.some((id: unknown) => !Number.isInteger(Number(id)) || Number(id) <= 0))) {
    return res.status(400).json({ error: "autoReplyContactIds must be an array of positive integers" });
  }
  const config = writeAiConfig({ autoReplyEnabled, autoReplyScope, autoReplyContactIds });
  return res.json(config);
});

app.get('/status', (req, res) => {
  res.json({
    connected: isConnected,
    qr: currentQR
  });
});

app.post('/sync-contacts', async (req, res) => {
  try {
    if (!syncContactsNow) {
      return res.status(503).json({ error: "WhatsApp belum terhubung" });
    }
    await syncContactsNow();
    return res.json({ success: true, message: "Sinkronisasi kontak WhatsApp dimulai" });
  } catch (error: any) {
    console.error("Contact sync error:", error);
    return res.status(503).json({ error: error?.message || "Gagal sinkronisasi kontak" });
  }
});

app.post('/restart', (req, res) => {
  console.log("Manual restart requested via API...");
  isConnected = false;
  currentQR = null;
  if (globalSock) {
    try {
      globalSock.end(new Error("Manual restart"));
    } catch (e) {}
  }
  
  import("fs").then(fs => {
    import("path").then(path => {
      try {
        const files = fs.readdirSync("auth_info_baileys");
        for (const file of files) {
          fs.rmSync(path.join("auth_info_baileys", file), { recursive: true, force: true });
        }
      } catch (e: any) {
        console.error("Gagal menghapus isi auth_info_baileys:", e.message);
      }
      connectToWhatsApp();
      res.json({ success: true, message: "Restarting WhatsApp connection..." });
    });
  });
});


const AI_CONFIG_PATH = "/app/prisma/ai-config.json";
function readAiConfig(): AiConfig {
  try {
    const raw = fs.readFileSync(AI_CONFIG_PATH, "utf8");
    return normalizeAiConfig(JSON.parse(raw));
  } catch {
    return normalizeAiConfig({});
  }
}

function writeAiConfig(config: Partial<AiConfig>): AiConfig {
  const next = normalizeAiConfig({ ...readAiConfig(), ...config });
  fs.writeFileSync(AI_CONFIG_PATH, JSON.stringify(next, null, 2));
  return next;
}

const PORT = process.env.API_PORT || 3001;
const server = app.listen(PORT, () => {
  console.log(`Bot API is running on port ${PORT}`);
});
const realtime = attachRealtime(server, process.env.REALTIME_SECRET || '',
  () => ({ connected: isConnected, qr: currentQR }));

connectToWhatsApp();
