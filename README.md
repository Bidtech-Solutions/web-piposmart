# Web Piposmart

Rebuild website **piposmart.com** (sebelumnya WordPress) oleh tim Bidtech.

| Layer     | Teknologi                                                       |
|-----------|-----------------------------------------------------------------|
| Frontend  | Next.js 16 (App Router, TypeScript, Tailwind CSS 4), i18n `id`/`en` |
| Backend   | Go 1.26, Gin, GORM, bcrypt, JWT (golang-jwt v5)                 |
| Database  | PostgreSQL 16                                                   |
| Storage   | RustFS (S3-compatible) via minio-go                            |
| Infra     | Docker Compose, Traefik (VPS KVM 4), Cloudflare DNS, GHCR       |

Domain sementara: **https://web.piposmart.com** (nanti pindah ke `piposmart.com`).

---

## Arsitektur

```
Cloudflare ──► Traefik (VPS KVM 4)
                 ├── web.piposmart.com/api/*  ──► backend  (Go :8080) ──┬─► postgres (internal)
                 └── web.piposmart.com/*      ──► frontend (Next :3000)  └─► rustfs   (internal)
```

- Frontend & API **satu domain** → tidak perlu CORS di production, cookie/token aman.
- Server component Next.js memanggil API lewat jaringan Docker (`API_INTERNAL_URL=http://backend:8080`);
  kode browser memanggil `/api/...` (same-origin).
- Bucket RustFS **privat**. File publik disajikan lewat `GET /api/v1/media/<key>` (di-cache Cloudflare).
- PostgreSQL & RustFS tidak punya port publik.

## Struktur

```
.github/workflows/web-piposmart.yml   CI/CD (test → GHCR → deploy VPS)
frontend/
  app/            routes (App Router)  — layout.tsx, page.tsx, artikel/
  components/     komponen UI
  i18n/           id.ts (default), en.ts, index.ts (helper & tipe)
  lib/            api.ts (fetch ke Go API), locale.ts (deteksi bahasa), actions.ts, site.ts
  assets/         aset yang di-import dari kode
  public/         file statis dengan URL tetap
backend/
  cmd/server/     entrypoint
  internal/
    config/       baca env
    database/     koneksi + AutoMigrate
    models/       User, Post, Media
    auth/         bcrypt + JWT
    middleware/   CORS, RequireAuth, RequireRole
    handlers/     health, auth, posts, media
    router/       semua route di bawah /api
    seed/         buat admin pertama dari env
    storage/      client RustFS (S3)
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

# 2) Backend — terminal 1
cd backend
set -a && source ../.env && set +a
go run ./cmd/server            # http://localhost:8080/api/health

# 3) Frontend — terminal 2 (default API_INTERNAL_URL/SITE_URL sudah sesuai; tidak perlu env file)
cd frontend
npm install
npm run dev                    # http://localhost:3000  (/api di-proxy ke :8080)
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

Workflow `.github/workflows/web-piposmart.yml`:

1. **PR ke `main`** → `go vet` + `go test`, `npm run lint` + `typecheck` (hanya bagian yang berubah).
2. **Push ke `main`** → build image yang berubah, push ke GHCR
   (`ghcr.io/<owner>/piposmart-backend|frontend:latest` + `:sha-<commit>`).
3. **Deploy** → `.env` dibuat dari GitHub Secrets, lalu `docker-compose.prod.yml` + `.env` di-upload ke
   `/opt/piposmart` di VPS, kemudian `docker compose pull` → `up -d --wait`.
4. **Bootstrap konten awal** → setelah container sehat, runner menjalankan
   `node scripts/import-site-content.mjs --api="https://${APP_DOMAIN}" --bootstrap --wait-health`
   menggunakan `ADMIN_EMAIL` & `ADMIN_PASSWORD`. Pada deploy pertama (saat DB & RustFS masih kosong),
   seluruh gambar aktif website, 9 artikel promo (3 promo beranda), dan 5 perangkat POS
   otomatis terimpor. Pada deploy berikutnya, modul yang sudah berisi data dilewati sehingga suntingan
   admin di production tidak pernah tertimpa.
5. **Run workflow** manual (workflow_dispatch) → build ulang semua & deploy.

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

- GitHub Variable (Repository atau Environment `production`): `APP_DOMAIN` (default bila belum diset: `piposmart.com`).
- Di `env:` workflow [`.github/workflows/web-piposmart.yml`](.github/workflows/web-piposmart.yml): `DEPLOY_PATH=/opt/piposmart`, `TRAEFIK_NETWORK=traefik-network`,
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
