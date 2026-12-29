# The PDF service (`server.mjs`) with its own Chrome. The version is Playwright's in package.json: upgrade both together.
FROM mcr.microsoft.com/playwright:v1.64.1-noble
WORKDIR /printer
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.mjs ./
USER pwuser
CMD ["node", "server.mjs"]
