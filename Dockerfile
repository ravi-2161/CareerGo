FROM node:22-slim

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY server.js ./
COPY server ./server
COPY frontend ./frontend
COPY public ./public

USER node
EXPOSE 3000

CMD ["node", "server.js"]
