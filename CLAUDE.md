# CLAUDE.md

Instruksi proyek ada di AGENTS.md (berlaku untuk semua agent & developer):

@AGENTS.md

## Perintah cepat

```bash
docker compose up -d                                   # PostgreSQL + RustFS lokal
cd backend && go run ./cmd/server                      # API :8080 (source .env dulu)
cd frontend && npm run dev                             # Web :3000
cd backend && go vet ./... && go test ./...            # cek backend
cd frontend && npm run lint && npm run typecheck       # cek frontend
```
