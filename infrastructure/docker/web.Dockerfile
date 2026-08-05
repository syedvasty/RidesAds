ARG APP=advertiser-web
FROM node:25-bookworm-slim AS build
ARG APP
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/${APP}/package.json apps/${APP}/package.json
RUN pnpm install --frozen-lockfile
COPY apps/${APP} apps/${APP}
RUN pnpm --filter @ridesads/${APP} build
ENV APP_NAME=${APP}
FROM node:25-bookworm-slim AS runtime
ARG APP
ENV NODE_ENV=production APP_NAME=${APP}
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/${APP} ./apps/${APP}
USER node
EXPOSE 3000
CMD ["sh","-c","node apps/${APP_NAME}/node_modules/next/dist/bin/next start apps/${APP_NAME} -p 3000"]
