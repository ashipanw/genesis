FROM node:20-alpine AS base
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 4000

# Drop root privileges
RUN addgroup -S genesis && adduser -S genesis -G genesis
USER genesis

CMD ["node", "src/server.js"]
