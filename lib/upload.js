// Upload gambar menggunakan URL eksternal (tidak ada file upload ke filesystem)
export async function saveFile(file) {
  // Jika input berupa string URL, langsung kembalikan
  if (typeof file === 'string') return file.trim() || '';
  return '';
}
export async function deleteFile(url) {
  // Tidak ada file fisik yang perlu dihapus
}
