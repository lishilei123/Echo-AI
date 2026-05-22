import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const cwd = process.cwd();
const rootEnv = resolve(cwd, '../.env');

config();
if (existsSync(rootEnv)) config({ path: rootEnv, override: false });

function readString(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`环境变量 ${name} 未配置。请检查 .env 文件(参考 .env.example)。`);
  }
  return value;
}

function readNumber(name: string, fallback: number): number {
  const value = process.env[name];
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`环境变量 ${name} 不是有效数字: ${value}`);
  return n;
}

function readHexKey(name: string, byteLength: number): Buffer {
  const value = readString(name);
  const expected = byteLength * 2;
  if (!/^[0-9a-fA-F]+$/.test(value) || value.length !== expected) {
    throw new Error(
      `环境变量 ${name} 必须是 ${expected} 位十六进制字符(${byteLength} 字节)。` +
        `当前长度 ${value.length}。生成命令: openssl rand -hex ${byteLength}`,
    );
  }
  return Buffer.from(value, 'hex');
}

export const env = {
  port: readNumber('PORT', 3001),
  nodeEnv: readString('NODE_ENV', 'development'),
  sessionSecret: readString('SESSION_SECRET'),
  encryptionKey: readHexKey('ENCRYPTION_KEY', 32),
  databaseFile: resolve(cwd, readString('DATABASE_URL', './data/echo.db')),
  uploadDir: resolve(cwd, readString('UPLOAD_DIR', './data/uploads')),
} as const;

export const isProd = env.nodeEnv === 'production';
