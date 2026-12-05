# Eingefrorene Builds von Releases

Gebaute Releases für die Ende-zu-Ende-Tests des Updates (`tests/e2e/update`, Architektur 11.6). Nie ändern: Sie zeigen, wie ein Gerät mit diesem Release vor dem Update aussieht.

| Ordner | Release | Gebaut |
|---|---|---|
| `0.3.1/` | v0.3.1, letzter Service Worker ohne Zeiger (R1) | 05.12.2026 aus dem Tag `v0.3.1` mit dessen `package-lock.json` (`git worktree add --detach … v0.3.1`, `npm ci`, `vite build`) |
