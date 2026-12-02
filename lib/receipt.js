// Struk hanya untuk pesanan yang pembayarannya sudah diterima / sedang diproses.
export const canReceipt = (o) => ['DIPROSES', 'DIKIRIM', 'SELESAI'].includes(o.status);
// Status pembayaran yang dicetak di struk.
export const payStatus = (o) => (o.method === 'COD' && o.status !== 'SELESAI' ? 'BAYAR SAAT PESANAN TIBA' : 'LUNAS');
