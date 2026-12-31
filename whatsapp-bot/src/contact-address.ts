/** Accept known WhatsApp address types; never append a second domain. */
export function resolveContactJid(value: string): string {
  const address = value.trim();
  const full = /^(\d+)(?::\d+)?@(s\.whatsapp\.net|c\.us|lid)$/.exec(address);
  if (full) {
    const [, user, domain] = full;
    if (domain !== 'lid' && (user.length < 7 || user.length > 15)) throw new Error('Invalid WhatsApp phone number');
    return `${user}@${domain === 'c.us' ? 's.whatsapp.net' : domain}`;
  }
  if (/^\d+(?:-\d+)?@g\.us$/.test(address)) return address;
  if (/^\d+-\d+$/.test(address)) return `${address}@g.us`;
  if (/^\+?\d{7,15}$/.test(address)) return `${address.replace(/^\+/, '')}@s.whatsapp.net`;
  throw new Error('Alamat kontak WhatsApp tidak valid atau ambigu. Sinkronkan kontak terlebih dahulu.');
}

/** Store phone contacts consistently while preserving explicit LID/group namespaces. */
export function contactStorageKey(value: string): string {
  const jid = resolveContactJid(value);
  return jid.endsWith('@s.whatsapp.net') ? jid.split('@')[0] : jid;
}
