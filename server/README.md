# Moorage server

The registry backend: a Django + Django REST Framework app that stores image blobs and manifests and serves the `moor` CLI and the web UI.

> ⚠️ **Known issue (fix planned before the first release)**
>
> Blob files in the `media/` folder can currently be downloaded directly through the media URL, without the per-repository access check.
> Until this is fixed, don't run the server anywhere untrusted users can reach it.

## Requirements

- **Python 3**
- **[uv](https://docs.astral.sh/uv/)** for package management
- **A database server**: PostgreSQL (recommended), MySQL or MariaDB

> **Don't use SQLite**, not even for development. `moor` uploads layers in parallel, and SQLite doesn't handle concurrent writes well, so pushes may crash.

Runs on Linux, macOS and Windows.

## Setup

```bash
cd server
uv sync
```

Configure the database connection, then create the tables:

```bash
uv run python manage.py migrate
```

<!-- TODO: how to configure the database (settings.py or env vars), and how to create the first user/token -->

## Run

Use **uvicorn**, in development and production:

```bash
uv run uvicorn core.asgi:application --host 0.0.0.0 --port 8000 --reload
```

> **Don't use `python manage.py runserver`**: pushing with the `moor` CLI won't work with it.

## Storage

The server creates a `media/` folder and keeps everything there:

```
media/registry/
├── blobs/sha256/<first 2 hex chars>/<hex>   # image layers and configs, stored once (deduplicated)
└── uploads/<session id>                     # temporary files for in-progress uploads
```

- Blobs are content-addressed: the file name is the blob's sha256, and the same layer is stored only once even if many repositories use it.
- Access goes through the database, not the file: a repository can only use blobs linked to it.
- **Back up `media/` together with the database.** Don't edit or delete files in it by hand.