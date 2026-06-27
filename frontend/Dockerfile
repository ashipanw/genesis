FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup -S genesis && adduser -S genesis -G genesis

COPY --from=builder /app/public ./public
COPY --from=builder --chown=genesis:genesis /app/.next/standalone ./
COPY --from=builder --chown=genesis:genesis /app/.next/static ./.next/static

USER genesis
EXPOSE 3000
ENV PORT=3000

CMD ["node", "server.js"]
