FROM node:20-alpine AS builder
WORKDIR /app

# Cài đặt thư viện
COPY package*.json ./
COPY prisma ./prisma/
COPY prisma7.config.ts ./
RUN npm ci

# Copy mã nguồn & build
COPY . .
RUN npx prisma generate
RUN npm run build

# Production Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma7.config.ts ./
COPY --from=builder /app/dev.db ./dev.db

EXPOSE 3000

CMD ["npm", "run", "start", "--", "-p", "3000"]
