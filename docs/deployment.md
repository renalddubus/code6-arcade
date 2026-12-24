# Deployment

Operations notes for the Docker image. Setup is in the [README](../README.md#deployment).

## Versions

Every push to `main` publishes `ghcr.io/renalddubus/code6-arcade` with the tags `latest`, the short
SHA, and `X.Y.Z` for `vX.Y.Z` git tags, plus a build version `MAJOR.MINOR.N`: `MAJOR.MINOR` comes
from `package.json` and `N` is the number of commits on `main`, so every merge publishes a new
version. The version is shown in the site footer and returned by `/api/health`.

The image runs the Next.js standalone server as an unprivileged user, keeps SQLite in the `/data`
volume, and reports its health on `/api/health`. Expose the port to Cloudflare only: the app reads
the client IP from `cf-connecting-ip` for rate limiting.

## Weekly release

Merge, wait for the image, then `docker compose pull && docker compose up -d`. The game's
`releaseDate` makes it the game of the week from that day, with no configuration change.

## Backups

To back up the scores, do not copy `arcade.sqlite` alone: the database runs in WAL mode and recent
writes may still sit in `arcade.sqlite-wal`. Use SQLite's online backup, built into Node:

```sh
docker compose exec arcade node -e "const s = require('node:sqlite'); \
  s.backup(new s.DatabaseSync('/data/arcade.sqlite'), '/data/backup.sqlite')"
docker compose cp arcade:/data/backup.sqlite ./arcade-$(date +%F).sqlite
```
