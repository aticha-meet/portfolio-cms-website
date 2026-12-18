FROM node:24-bookworm-slim
WORKDIR /workspace
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && npm install -g pnpm@10.12.4
COPY . .
RUN pnpm install --frozen-lockfile && pnpm generate
CMD ["pnpm","dev"]
