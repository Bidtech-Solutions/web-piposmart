# Web Piposmart

Rebuild website **piposmart.com** (sebelumnya WordPress) oleh tim Bidtech.

| Layer        | Teknologi                                                       |
|--------------|-----------------------------------------------------------------|
| Web Publik   | Next.js 16 (App Router, TypeScript, Tailwind CSS 4)             |
| CMS Frontend | React 19 + Vite + TypeScript + Tailwind CSS 4 + TanStack Query  |
| CMS Backend  | Go 1.26, Gin, GORM, bcrypt, JWT cookie HttpOnly (embed SPA)     |
| Database     | PostgreSQL 16                                                   |
| Storage      | RustFS (S3-compatible) via minio-go                             |
| Infra        | Docker Compose, Traefik (VPS KVM 4), Cloudflare DNS, GHCR       |

Domain: **https://piposmart.com** (web publik) & **https://cms.piposmart.com** (CMS marketing).

---

## Arsitektur

```
Cloudflare ──► Traefik (VPS KVM 4)
                 ├── cms.piposmart.com/* ──► backend  (Go + Vite SPA :8080) ──┬─► postgres (internal)
                 └── piposmart.com/*     ──► frontend (Next.js :3000)          └─► rustfs   (internal)
```

- CMS (`cms.piposmart.com`) menyajikan frontend React + Vite ter-embed sekaligus `/api/*` dari 1 container Go; auth menggunakan cookie `HttpOnly` (`SameSite=Strict`) + verifikasi CSRF `Origin`.
- Server component Next.js memanggil CMS lewat jaringan Docker (`CMS_INTERNAL_URL=http://backend:8080`);
  rewrite Next.js hanya meneruskan endpoint publik (`/api/v1/media/*`, komentar, inquiry, view) agar URL media lama tetap berjalan tanpa mengekspos `/api/v1/admin/*`.
- Bucket RustFS **privat**. File publik disajikan lewat `GET /api/v1/media/<key>` (di-cache Cloudflare).
- PostgreSQL & RustFS tidak punya port publik.

## Struktur

```
.github/workflows/
  piposmart-cms.yml  CI/CD CMS (Vite + Go → GHCR → deploy VPS + bootstrap)
  piposmart-web.yml  CI/CD Web publik (Next.js → GHCR → deploy VPS)
piposmart-web/
  app/               routes (App Router) — layout.tsx, (marketing)/
  components/        komponen UI marketing
  lib/               api.ts (fetch ke CMS), copy.ts (teks publik ID), site.ts
  assets/            aset yang di-import dari kode
  public/            file statis dengan URL tetap
piposmart-cms/
  Dockerfile         multi-stage build (Vite → embed ke binary Go)
  frontend/          React + Vite + Tailwind + TanStack Query (panel CMS)
  backend/
    cmd/server/      entrypoint
    internal/
      config/        baca env (termasuk CMS_DOMAIN)
      database/      koneksi + AutoMigrate
      models/        User, Post, Media, Device, Partner, Plan, Customer, Comment, Inquiry
      auth/          bcrypt + JWT
      middleware/    SecurityHeaders, CORS, RequireSameOrigin, RequireAuth (cookie), RequireRole
      handlers/      health, auth, posts, media, content, devices, comments, inquiries, users
      webui/         embed dist Vite + SPA fallback
      router/        semua route /api + fallback SPA
      seed/          buat admin pertama dari env
      storage/       client RustFS (S3)
docker-compose.yml        dev lokal
docker-compose.prod.yml   production (image dari GHCR + label Traefik)
```

## Menjalankan di lokal

Prasyarat: Docker, Go 1.26+, Node.js 22+.

### Opsi A — semua di container

```bash
cp .env.example .env
docker compose up -d --build   # PostgreSQL + RustFS + backend + frontend
```

Web: http://localhost:3000 · API: http://localhost:8080/api/health.
Setelah mengubah kode, jalankan lagi `docker compose up -d --build` agar image dibangun ulang.

### Opsi B — infra di container, app di host (hot reload)

```bash
cp .env.example .env

# 1) Infra: PostgreSQL (5432) + RustFS (S3 :9000, console :9001)
docker compose up -d postgres rustfs

# 2) CMS Backend — terminal 1
cd piposmart-cms/backend
set -a && source ../../.env && set +a
go run ./cmd/server            # http://localhost:8080/api/health

# 3) CMS Frontend (Vite) — terminal 2
cd piposmart-cms/frontend
npm install
npm run dev                    # http://localhost:5173  (/api di-proxy ke :8080)

# 4) Web Publik (Next.js) — terminal 3
cd piposmart-web
npm install
npm run dev                    # http://localhost:3000  (endpoint publik di-rewrite ke :8080)
```

Admin pertama dibuat otomatis dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default dev: `admin@piposmart.local` / `admin12345`).
Console RustFS: http://localhost:9001 (`rustfsadmin` / `rustfsadmin`).

## API (v1)

| Method | Path                          | Auth            |
|--------|-------------------------------|-----------------|
| GET    | `/api/health`                 | –               |
| POST   | `/api/v1/auth/login`          | –               |
| GET    | `/api/v1/auth/me`             | Bearer          |
| GET    | `/api/v1/posts?locale=id`     | –               |
| GET    | `/api/v1/posts/:slug`         | –               |
| GET    | `/api/v1/media/*key`          | –               |
| GET/POST | `/api/v1/admin/posts`       | admin/editor    |
| PUT/DELETE | `/api/v1/admin/posts/:id` | admin/editor    |
| GET/POST | `/api/v1/admin/media`       | admin/editor    |
| DELETE | `/api/v1/admin/media/:id`     | admin           |

```bash
curl -s localhost:8080/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@piposmart.local","password":"admin12345"}'
```

## CI/CD

Workflow dipecah per aplikasi:
- [`.github/workflows/piposmart-cms.yml`](.github/workflows/piposmart-cms.yml) — memantau `piposmart-cms/**` dan `scripts/import-site-content.mjs`, mem-build image CMS tunggal (Vite ter-embed di Go), deploy ke VPS, lalu menjalankan bootstrap konten awal ke `https://${CMS_DOMAIN}`.
- [`.github/workflows/piposmart-web.yml`](.github/workflows/piposmart-web.yml) — memantau `piposmart-web/**`, mem-build image Next.js publik, dan deploy `frontend` ke VPS.

> `.env` di VPS **ditimpa setiap deploy**. Jangan edit manual di server — ubah GitHub Secrets lalu re-run.

### GitHub Secrets

| Secret              | Isi                                                     |
|---------------------|---------------------------------------------------------|
| `VPS_HOST`          | IP VPS KVM 4                                            |
| `VPS_USER`          | `root`                                                  |
| `VPS_PORT`          | `22`                                                    |
| `VPS_SSH_KEY`       | private key SSH (isi penuh, termasuk header BEGIN/END)  |
| `POSTGRES_USER`     | mis. `piposmart`                                        |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24`                                  |
| `POSTGRES_DB`       | mis. `piposmart`                                        |
| `RUSTFS_ACCESS_KEY` | `openssl rand -hex 12`                                  |
| `RUSTFS_SECRET_KEY` | `openssl rand -hex 24`                                  |
| `JWT_SECRET`        | `openssl rand -hex 32` (min. 32 karakter)               |
| `ADMIN_EMAIL`       | email admin pertama                                     |
| `ADMIN_PASSWORD`    | password admin pertama                                  |

Nilai secret tidak boleh mengandung tanda kutip tunggal `'`. Gunakan output `openssl rand -hex`.

### Konfigurasi non-rahasia (GitHub Variables & `env:` workflow)

- GitHub Variables (Repository atau Environment `production`): `APP_DOMAIN` (default `piposmart.com`) dan `CMS_DOMAIN` (default `cms.piposmart.com`).
- Di `env:` workflow `.github/workflows/piposmart-*.yml`: `DEPLOY_PATH=/opt/piposmart`, `TRAEFIK_NETWORK=traefik-network`,
  `TRAEFIK_ENTRYPOINT=websecure`, `TRAEFIK_CERTRESOLVER=letsencrypt` — **samakan dengan setup Traefik
  yang sudah ada di VPS** (`docker network ls`, cek static config Traefik untuk nama entrypoint & certresolver).

## Operasional di VPS

```bash
cd /opt/piposmart
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f backend
# Backup database
docker exec piposmart-db pg_dump -U <user> <db> | gzip > piposmart-$(date +%F).sql.gz
# Console RustFS (lewat SSH tunnel)
ssh -L 19001:127.0.0.1:19001 root@<vps>   # lalu buka http://localhost:19001
```

Rollback: set `IMAGE_TAG='sha-<commit>'` di `.env` VPS lalu `up -d` (hanya untuk commit yang image-nya dibuild),
atau revert commit di `main` agar CI deploy ulang.
