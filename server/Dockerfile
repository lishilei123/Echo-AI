FROM node:24-bookworm-slim AS build

WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json
RUN corepack pnpm install --frozen-lockfile

COPY server ./server
COPY shared ./shared
RUN corepack pnpm --filter ./server run build
RUN corepack pnpm --filter ./server --prod deploy /prod

FROM node:24-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /prod ./
EXPOSE 3001
CMD ["node", "dist/index.js"]
