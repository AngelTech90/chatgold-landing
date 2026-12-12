# syntax=docker/dockerfile:1
FROM oven/bun:1.4.3-slim AS build
WORKDIR /landing
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . ./
RUN bun test && bun run build && bun build server.ts --target bun --minify --outfile /out/server.js

FROM oven/bun:1.4.3-slim
WORKDIR /app
COPY --from=build /out/server.js ./server.js
COPY --from=build /landing/dist ./dist
ENV LANDING_DIST=/app/dist
USER bun
EXPOSE 8200
ENTRYPOINT ["bun", "run", "/app/server.js"]
