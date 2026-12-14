FROM node:20.19.2-alpine3.22 AS builder
WORKDIR /code
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN npm run build

FROM node:20.19.2-alpine3.22 AS runner

WORKDIR /code

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1


# Copy ONLY required standalone files
COPY --from=builder /code/.next/standalone ./
COPY --from=builder /code/.next/static ./.next/static
COPY --from=builder /code/public ./public



CMD ["node", "server.js"]