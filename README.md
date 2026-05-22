# Echo-AI

一个极简 AI 对话 Web 项目。首版包含用户/管理员登录、邀请注册、管理员模型密钥配置、OpenAI 兼容模型接入和流式对话。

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
3. 新建 OpenAI 兼容模型,填写显示名、Base URL、模型 ID 和 API Key。
4. 返回对话页,选择模型后开始发送消息。
5. 管理后台 → 邀请管理可生成普通用户注册链接。

## 常用命令

```bash
npm exec --yes pnpm@9.12.0 -- run typecheck
npm exec --yes pnpm@9.12.0 -- run build
npm exec --yes pnpm@9.12.0 -- --dir server run dev
npm exec --yes pnpm@9.12.0 -- --dir client run dev
```

## 当前范围

已完成 M1 可演示链路:账号、管理员模型配置、会话列表、流式对话、邀请注册、管理员查看用户会话入口。

暂未实现:附件识别、System Prompt UI、消息编辑/重新生成、深色模式切换、审计日志页面、Docker 部署。
