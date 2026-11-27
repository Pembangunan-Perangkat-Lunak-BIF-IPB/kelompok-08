// Batas ukuran berkas unggahan di sisi browser (dicek SEBELUM diunggah).
// Setiap berkas (.bed, .bim, .fam, .vcf, atau fenotipe) maksimum 50 MB.

export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per berkas

export const fmtBytes = (bytes: number): string => {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
};

// Pesan error bila satu berkas melebihi batas, atau null bila masih diizinkan
export function sizeError(file: File): string | null {
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" berukuran ${fmtBytes(file.size)}, melebihi batas maksimum ${fmtBytes(MAX_FILE_BYTES)} per berkas.`;
  }
  return null;
}