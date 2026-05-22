import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { env } from '../env.js';

export type AttachmentKind = 'image' | 'document';

export const MAX_FILE_BYTES = 20 * 1024 * 1024; // 单文件 20MB
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 图片 10MB
export const MAX_ATTACHMENTS = 5;

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp']);
const DOC_EXT = new Set([
  'pdf', 'docx', 'md', 'markdown', 'txt', 'csv', 'json', 'yaml', 'yml', 'xml',
  'xlsx', 'xls', 'py', 'js', 'ts', 'tsx', 'jsx', 'go', 'rs', 'java', 'c', 'cpp',
  'h', 'hpp', 'sh', 'sql', 'html', 'css',
]);

const TEXT_MIME: Record<string, string> = {
  md: 'text/markdown', markdown: 'text/markdown', txt: 'text/plain', csv: 'text/csv',
  json: 'application/json', yaml: 'application/x-yaml', yml: 'application/x-yaml',
  xml: 'application/xml', html: 'text/html', css: 'text/css', sql: 'application/sql',
};

export class FileError extends Error {}

export function extOf(filename: string): string {
  return (filename.toLowerCase().split('.').pop() ?? '').trim();
}

export function kindOf(ext: string): AttachmentKind | null {
  if (IMAGE_EXT.has(ext)) return 'image';
  if (DOC_EXT.has(ext)) return 'document';
  return null;
}

// 按 magic number 嗅探真实类型(只对有签名的二进制类型),不信任扩展名。
function sniffMime(buf: Buffer): string | null {
  if (buf.length >= 4) {
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'image/gif';
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'application/pdf';
    if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return 'application/zip';
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

const SNIFF_REQUIRED: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  pdf: 'application/pdf', docx: 'application/zip', xlsx: 'application/zip', xls: 'application/zip',
};

export interface ValidatedFile {
  filename: string;
  mime: string;
  kind: AttachmentKind;
  size: number;
}

// 校验扩展名白名单 + 大小 + magic number,并返回入库用的 mime/kind。
export function validateFile(buffer: Buffer, rawName: string): ValidatedFile {
  const filename = (rawName.split(/[\\/]/).pop() ?? 'file').slice(0, 200) || 'file';
  const ext = extOf(filename);
  const kind = kindOf(ext);
  if (!kind) throw new FileError(`不支持的文件类型: .${ext || '未知'}`);

  const limit = kind === 'image' ? MAX_IMAGE_BYTES : MAX_FILE_BYTES;
  if (buffer.length > limit) {
    throw new FileError(`文件超过大小限制(${Math.round(limit / 1024 / 1024)}MB)`);
  }
  if (buffer.length === 0) throw new FileError('空文件');

  const expected = SNIFF_REQUIRED[ext];
  if (expected) {
    const sniffed = sniffMime(buffer);
    if (sniffed !== expected) {
      throw new FileError('文件内容与扩展名不一致,已拒绝');
    }
  }

  let mime: string;
  if (kind === 'image') {
    mime = sniffMime(buffer) ?? 'application/octet-stream';
  } else if (ext === 'docx') {
    mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  } else if (ext === 'xlsx' || ext === 'xls') {
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else {
    mime = TEXT_MIME[ext] ?? 'text/plain';
  }

  return { filename, mime, kind, size: buffer.length };
}

export function sha256(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

function tmpDir(userId: number): string {
  return join(env.uploadDir, String(userId), 'tmp');
}

function finalDir(userId: number, messageId: number): string {
  return join(env.uploadDir, String(userId), String(messageId));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface TmpMeta {
  filename: string;
  mime: string;
  kind: AttachmentKind;
  size: number;
}

// 上传:落到 tmp 区,元数据写入同名 .json 旁车文件,返回 token(uuid)。
export async function storeTemp(userId: number, file: ValidatedFile, buffer: Buffer): Promise<string> {
  const token = randomUUID();
  const dir = tmpDir(userId);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${token}.bin`), buffer, { mode: 0o600 });
  const meta: TmpMeta = { filename: file.filename, mime: file.mime, kind: file.kind, size: file.size };
  await writeFile(join(dir, `${token}.json`), JSON.stringify(meta), 'utf-8');
  return token;
}

export interface ResolvedTemp extends TmpMeta {
  buffer: Buffer;
  sha256: string;
}

export async function readTemp(userId: number, token: string): Promise<ResolvedTemp | null> {
  if (!UUID_RE.test(token)) return null;
  const dir = tmpDir(userId);
  const binPath = join(dir, `${token}.bin`);
  const metaPath = join(dir, `${token}.json`);
  if (!existsSync(binPath) || !existsSync(metaPath)) return null;
  const buffer = await readFile(binPath);
  const meta = JSON.parse(await readFile(metaPath, 'utf-8')) as TmpMeta;
  return { ...meta, buffer, sha256: sha256(buffer) };
}

// 发送时把 tmp 文件落位到 <userId>/<messageId>/<filename>,返回最终存储路径。
export async function commitTemp(
  userId: number,
  token: string,
  messageId: number,
  meta: TmpMeta,
): Promise<string> {
  const dir = finalDir(userId, messageId);
  await mkdir(dir, { recursive: true });
  const safeName = (meta.filename.split(/[\\/]/).pop() ?? 'file').replace(/[\x00-\x1f]/g, '') || 'file';
  const dest = join(dir, safeName);
  await rename(join(tmpDir(userId), `${token}.bin`), dest).catch(async () => {
    // 跨设备 rename 失败时回退为拷贝
    const buf = await readFile(join(tmpDir(userId), `${token}.bin`));
    await writeFile(dest, buf, { mode: 0o600 });
  });
  await rm(join(tmpDir(userId), `${token}.json`)).catch(() => undefined);
  return dest;
}

export async function deleteUserMessageFiles(userId: number, messageId: number): Promise<void> {
  await rm(finalDir(userId, messageId), { recursive: true, force: true }).catch(() => undefined);
}

export async function deleteUserFiles(userId: number): Promise<void> {
  await rm(join(env.uploadDir, String(userId)), { recursive: true, force: true }).catch(() => undefined);
}

// 防止下载越权:确保解析后的路径仍位于 uploadDir 内。
export function isInsideUploadDir(p: string): boolean {
  const root = resolve(env.uploadDir);
  const target = resolve(p);
  return target === root || target.startsWith(root + (process.platform === 'win32' ? '\\' : '/'));
}
