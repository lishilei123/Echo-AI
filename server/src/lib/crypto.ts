import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../env.js';

const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

export interface Encrypted {
  cipher: string;
  iv: string;
  tag: string;
}

export function encryptSecret(plain: string): Encrypted {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, env.encryptionKey, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    cipher: enc.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function decryptSecret({ cipher, iv, tag }: Encrypted): string {
  const decipher = createDecipheriv(ALGO, env.encryptionKey, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const dec = Buffer.concat([decipher.update(Buffer.from(cipher, 'base64')), decipher.final()]);
  return dec.toString('utf8');
}

export function maskApiKey(plain: string): string {
  if (plain.length <= 8) return '****';
  return `${plain.slice(0, 3)}***${plain.slice(-4)}`;
}
