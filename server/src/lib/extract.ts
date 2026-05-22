import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export const MAX_TEXT_CHARS = 100_000;

// 把文档抽取为纯文本。图片不走这里(交给 vision)。
export async function extractDocumentText(
  buffer: Buffer,
  filename: string,
  mime: string,
): Promise<string> {
  const ext = (filename.toLowerCase().split('.').pop() ?? '').trim();
  let text = '';

  if (ext === 'docx' || mime.includes('wordprocessingml')) {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    text = result?.value ?? '';
  } else if (ext === 'pdf' || mime === 'application/pdf') {
    // 用 lib 子路径导入,避开 pdf-parse 顶层的调试代码。
    const pdf = require('pdf-parse/lib/pdf-parse.js');
    const result = await pdf(buffer);
    text = result?.text ?? '';
  } else if (ext === 'xlsx' || ext === 'xls' || mime.includes('spreadsheet')) {
    const XLSX = require('xlsx');
    const wb = XLSX.read(buffer, { type: 'buffer' });
    text = (wb.SheetNames as string[])
      .map((name) => `# ${name}\n${XLSX.utils.sheet_to_csv(wb.Sheets[name])}`)
      .join('\n\n');
  } else {
    // md / txt / csv / json / yaml / xml / 代码:按 UTF-8 纯文本读取。
    text = buffer.toString('utf-8');
  }

  text = text.replace(/\x00/g, '').trim();
  if (text.length > MAX_TEXT_CHARS) {
    text = `${text.slice(0, MAX_TEXT_CHARS)}\n\n[内容超过 ${MAX_TEXT_CHARS} 字符,已截断]`;
  }
  return text;
}
