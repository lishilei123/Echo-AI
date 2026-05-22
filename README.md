# Echo-AI

一个极简 AI 对话 Web 项目。首版包含用户/管理员登录、邀请注册、管理员模型密钥配置、OpenAI 兼容与 Anthropic 模型接入、流式对话、附件、审计日志和 Docker 部署。

## 技术栈

- Monorepo: pnpm workspace
- 前端: Vite + React + TypeScript + Tailwind CSS + Zustand
- 后端: Node.js + Hono + SQLite + Drizzle ORM
- 安全: Argon2id 密码哈希、HttpOnly 服务端会话、AES-256-GCM 加密模型 API Key

## 快速开始

```bash
npm exec --yes pnpm@9.12.0 -- install
```

复制环境变量文件并填入密钥:

```bash
cp .env.example .env
```

需要配置:

- `SESSION_SECRET`: 任意足够长的随机字符串,修改后会让现有登录失效
- `ENCRYPTION_KEY`: 64 位十六进制字符串,用于加密模型 API Key

生成示例:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

启动开发环境:

```bash
npm exec --yes pnpm@9.12.0 -- run dev
```

默认地址:

- 前端: http://localhost:5173
- 后端: http://localhost:3001
- Health: http://localhost:3001/api/health

## 首次使用

1. 打开 `http://localhost:5173/register?bootstrap=1` 创建第一个管理员账号。
2. 登录后进入管理后台 → 模型管理。
3. 新建 OpenAI 兼容或 Anthropic 模型,填写显示名、Base URL、模型 ID 和 API Key；支持图片的模型需勾选“支持图片”。
4. 返回对话页,选择模型后开始发送消息。
5. 管理后台 → 邀请管理可生成普通用户注册链接。

## 常用命令

```bash
npm exec --yes pnpm@9.12.0 -- run typecheck
npm exec --yes pnpm@9.12.0 -- run build
npm exec --yes pnpm@9.12.0 -- --dir server run dev
npm exec --yes pnpm@9.12.0 -- --dir client run dev
```

## Docker 部署

准备 `.env` 或 shell 环境变量,至少包含:

```bash
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
```

启动:

```bash
docker compose up -d --build
```

默认访问 `http://localhost:8080`,SQLite 数据库和上传文件保存在 `echo-data` volume 中。

## 当前范围

已完成:

- 账号系统:邀请注册、首位管理员引导、登录(7 天免登录)、登出、登录失败锁定、HttpOnly 会话。
- 对话:多会话、流式输出、停止生成、Markdown 渲染、按月份分组的会话列表。
- 会话级 System Prompt 编辑(对话顶部可折叠编辑器)。
- 重新生成:丢弃末尾 AI 回答,用相同上下文重新请求;包含历史附件上下文。
- 用户消息编辑并重发:编辑后截断后续上下文并重新生成回答。
- 文件附件:最多 5 个附件,图片 10MB、文档 20MB;支持图片视觉输入、PDF/DOCX/XLSX/Markdown/文本/代码等文档抽取,并提供下载。
- 模型管理:OpenAI 兼容协议与 Anthropic Messages 协议接入、API Key 以 AES-256-GCM 加密入库并掩码展示、上游模型自动发现、视觉模型标记。
- 管理后台:用户管理、模型管理、邀请管理、审计日志(登录/改模型/查看他人会话等关键事件,保留 90 天)、查看任意用户会话(写审计日志)。
- 深色模式:顶栏一键切换并持久化。
