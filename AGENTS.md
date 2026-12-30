# AGENTS.md — panduan untuk AI coding agent & developer

Rebuild website piposmart.com (sebelumnya WordPress). Monorepo: `piposmart-web/` (Next.js publik) + `piposmart-cms/` (React + Vite ter-embed di backend Go).
Baca `README.md` untuk arsitektur, cara menjalankan, dan CI/CD.

## Aturan umum

- Seluruh UI berbahasa **Indonesia** (`lang="id"`). Fitur i18n/dwibahasa telah dihapus.
- Jangan commit `.env` atau secret apa pun. Tambah variabel baru → update `.env.example`,
  `docker-compose*.yml`, dan (jika production) step "Generate .env" di workflow + tabel secret di README.
- Jangan ubah `name:` di `docker-compose.prod.yml` atau nama volume — data production ada di volume itu.
- CMS (`cms.piposmart.com`) melayani `/api/*` sekaligus frontend SPA ter-embed dari 1 container Go.
- Auth CMS menggunakan cookie `HttpOnly` (`SameSite=Strict`) + proteksi CSRF `Origin`; jangan pernah mengembalikan token JWT ke JavaScript.
- Commit kecil dan fokus; PR ke `main`. Push ke `main` = deploy ke production.

## Frontend (`piposmart-web/`)

- Next.js 16 App Router + TypeScript + Tailwind CSS 4. Versi ini punya breaking changes —
  cek `piposmart-web/node_modules/next/dist/docs/` sebelum memakai API yang belum familiar (lihat bagian "Next.js agent rules" di bawah).
- `params`, `searchParams`, `cookies()`, `headers()` bersifat async — selalu `await`.
- Teks statis publik berada di `lib/copy.ts` atau langsung di komponen; halaman publik ada di `app/(marketing)/`.
- Data dari API lewat `lib/api.ts`. Gunakan `safe()` untuk section yang tidak kritis agar halaman
  tetap tampil saat API down.
- Server component default; `"use client"` hanya bila perlu state/event.
- Warna brand: kelas `text-brand`/`bg-brand` (variabel `--brand` di `app/globals.css`).
- Cek sebelum commit: `npm run lint && npm run typecheck && npm run build`.

## CMS (`piposmart-cms/`)

- **Frontend (`piposmart-cms/frontend/`)**: React 19 + Vite + TypeScript + Tailwind CSS 4 + React Router + TanStack Query + TipTap.
  - Berkomunikasi same-origin ke `/api/v1/*` (`credentials: "include"`).
  - Cek sebelum commit: `npm run lint && npm run typecheck && npm run build`.
- **Backend (`piposmart-cms/backend/`)**: Go 1.26, Gin, GORM (PostgreSQL), bcrypt, golang-jwt v5, minio-go (RustFS).
  - Layout: `cmd/server` (entrypoint) → `internal/{config,database,models,auth,middleware,handlers,router,seed,storage,webui}`.
  - Production Dockerfile (`piposmart-cms/Dockerfile`) mem-build Vite lalu meng-embed `dist/` ke `internal/webui/dist` dalam 1 binary Go.
  - Konfigurasi hanya dari env (`internal/config`). Tambah field di `Config` + default yang aman.
  - Model baru → tambahkan ke `models.All()` (AutoMigrate saat start). Perubahan skema yang merusak data (rename/drop kolom) butuh migrasi terversi — diskusikan dulu.
  - Respons error: `{"error": "..."}` via `respondError`. JSON field `snake_case`.
  - Route publik di grup `v1`; route admin di grup `admin` (cookie `RequireAuth` + `RequireSameOrigin` + `RequireRole` / `RequireAnyPermission`).
  - Password selalu `auth.HashPassword`; jangan pernah mengembalikan `PasswordHash` (`json:"-"`).
  - Upload: validasi tipe dari isi file, batas 10 MB, key `uploads/YYYY/MM/<uuid>.<ext>`.
  - Cek sebelum commit: `go vet ./... && go test ./...`.

## Infra

- Production: VPS KVM 4, Traefik (network eksternal `traefik`), Cloudflare DNS, image dari GHCR.
- Domain sementara `web.piposmart.com` (env `APP_DOMAIN` di workflow).
- Jangan build image di server; CI yang build, VPS hanya `pull`.

## Next.js agent rules (frontend)

<!-- BEGIN:nextjs-agent-rules -->

### This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `piposmart-web/node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` into `piposmart-web/AGENTS.md` — verify at `piposmart-web/node_modules/next/dist/server/lib/generate-agent-files.js`. Isi blok ini sengaja disalin ke sini; jika `piposmart-web/AGENTS.md` muncul lagi setelah `next dev`, hapus saja (jangan di-commit).

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

### Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
