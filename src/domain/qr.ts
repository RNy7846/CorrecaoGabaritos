import qrcode from "qrcode-generator";

export const QR_PREFIX = "GB1:";
const TOKEN_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const SHORT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O, 1/I

function randomString(alphabet: string, n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return s;
}

/** Token opaco de 80 bits: o QR Code não contém nenhum dado pessoal. */
export const newToken = () => randomString(TOKEN_ALPHABET, 16);
export const newShortCode = () => randomString(SHORT_ALPHABET, 8);
export const formatShortCode = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`;

export const qrPayload = (token: string) => `${QR_PREFIX}${token}`;

export function parseToken(text: string | null | undefined): string | null {
  if (!text || !text.startsWith(QR_PREFIX)) return null;
  const t = text.slice(QR_PREFIX.length).trim();
  return /^[A-Z2-7]{16}$/.test(t) ? t : null;
}

/** Matriz do QR (versão 1, correção M, modo alfanumérico): true = módulo escuro. Sem zona de silêncio. */
export function qrMatrix(text: string): boolean[][] {
  const qr = qrcode(1, "M");
  qr.addData(text, "Alphanumeric");
  qr.make();
  const n = qr.getModuleCount();
  const m: boolean[][] = [];
  for (let r = 0; r < n; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < n; c++) row.push(qr.isDark(r, c));
    m.push(row);
  }
  return m;
}
