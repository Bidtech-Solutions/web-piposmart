# syntax=docker/dockerfile:1

# ---- 1. Build CMS frontend (React + Vite) ----
FROM node:22-alpine AS webui
WORKDIR /web
ARG VITE_PUBLIC_SITE_URL=https://piposmart.com
ENV VITE_PUBLIC_SITE_URL=$VITE_PUBLIC_SITE_URL
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2. Build Go backend with embedded Vite dist ----
FROM golang:1.26-alpine AS build
WORKDIR /src
RUN apk add --no-cache ca-certificates tzdata

COPY backend/go.mod backend/go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY backend/ ./
RUN rm -rf ./internal/webui/dist
COPY --from=webui /web/dist ./internal/webui/dist

RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

# ---- 3. Minimal runtime ----
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata wget \
 && addgroup -S app && adduser -S -G app app
ENV TZ=Asia/Jakarta \
    APP_ENV=production \
    PORT=8080
COPY --from=build /out/server /usr/local/bin/server
USER app
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/api/health >/dev/null || exit 1
ENTRYPOINT ["/usr/local/bin/server"]
