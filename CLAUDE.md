# CLAUDE.md

Instruksi proyek ada di AGENTS.md (berlaku untuk semua agent & developer):

@AGENTS.md

## Perintah cepat

```bash
docker compose up -d                                              # PostgreSQL + RustFS lokal
cd piposmart-cms/backend && go run ./cmd/server                   # API CMS :8080 (source .env dulu)
cd piposmart-cms/frontend && npm run dev                          # CMS UI :5173 (/api proxy ke :8080)
cd piposmart-web && npm run dev                                   # Web Publik :3000
cd piposmart-cms/backend && go vet ./... && go test ./...         # cek backend CMS
cd piposmart-cms/frontend && npm run lint && npm run typecheck    # cek frontend CMS
cd piposmart-web && npm run lint && npm run typecheck             # cek web publik
```
