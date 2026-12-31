export function messageStatus(status: number | null) {
  switch (status) {
    case 0: return { label: 'Gagal dikirim', kind: 'failed' } as const;
    case 1: return { label: 'Menunggu WhatsApp', kind: 'pending' } as const;
    case 2: return { label: 'Terkirim ke WhatsApp', kind: 'sent' } as const;
    case 3: return { label: 'Diterima perangkat penerima', kind: 'delivered' } as const;
    case 4: case 5: return { label: 'Dibaca di WhatsApp', kind: 'read' } as const;
    default: return { label: 'Status WhatsApp belum tersedia', kind: 'unknown' } as const;
  }
}
