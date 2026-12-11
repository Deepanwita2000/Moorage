<div align="center">

# ⚓ Moorage

**An open-source, self-hosted container image registry, with its own CLI and web UI.**

*Where your images come to rest.*

![Status](https://img.shields.io/badge/status-early%20development-orange)
![License](https://img.shields.io/badge/license-Apache--2.0-blue)
![Platform](https://img.shields.io/badge/platform-linux-lightgrey)
![Backend](https://img.shields.io/badge/backend-Django%20%2B%20DRF-green)
![Web UI](https://img.shields.io/badge/UI-Next.js-black)
![CLI](https://img.shields.io/badge/CLI-Rust-b7410e)

</div>

---

> 🚧 **Early development**
>
> Moorage works end to end (create a repository, push, pull), but it is young.
> The protocol, CLI commands and database schema may still change.
> Don't expose it to the internet or use it in production yet.

---

## What is Moorage?

A *moorage* is a place where ships are tied up and kept safe.
Moorage does the same for your container images. It is a registry you host yourself, so you can store and share images without depending on a third-party hub.

It comes with:

- **A registry backend**: stores image layers and manifests
- **The `moor` CLI**: pushes images from your local Docker and pulls them back into it
- **A web UI**: create and browse your repositories

> **Note:** Moorage uses its own simple HTTP protocol. It is **not** a Docker Registry API implementation, so `docker push` / `docker pull` won't talk to it directly. Use the `moor` CLI instead.

## Features

- **Create repositories and view their details** in the web UI
- **Push and pull images** with the `moor` CLI
- **Token authentication**
- **Layer deduplication**: each layer is stored once on disk, however many repositories use it
- **Per-repository access**: knowing a layer's digest never gives you access to it
- **Integrity checks**: sha256 verified on every upload and download

See the [Roadmap](#roadmap) for what's coming next.

## How it works

1. **Create a repository** in the web UI, and open it to see its details.
2. **Push** with `moor`: it exports the image from your local Docker and uploads only the layers the server doesn't already have for you.
3. **Pull** with `moor`: it downloads and verifies the layers, then loads the image into your local Docker.

## Requirements

- **Linux**: the only platform tested so far
- **Docker Engine**, installed and running: `moor` talks to the local Docker socket (`/var/run/docker.sock`) to export and load images
- **Python 3** for the server
- **Node.js** for the web UI
- **Rust (stable)** to build the CLI

## Getting started

Step-by-step installation and usage guides are coming soon.

## Tech stack

- **Backend:** Python, Django, Django REST Framework
- **Storage:** content-addressed blobs on the local filesystem, metadata in the database
- **Frontend:** Next.js
- **CLI:** `moor`, written in Rust

## Roadmap

**In progress**

- [ ] Installation and configuration docs

**Planned**

- [ ] Delete tags and images
- [ ] Share repositories with other users (pull is owner-only for now)
- [ ] Multi-arch images
- [ ] HTTPS, configurable host/ports and `DOCKER_HOST` support
- [ ] Faster push and pull (streaming, compression)
- [ ] **Sonar**: vulnerability scanning for stored images
- [ ] **Shipyard**: build images in the cloud straight from your source

## Contributing

Contributions are welcome, even at this early stage. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before you start.
 
Have an idea? Share it in [Discussions](../../discussions). Found a bug? [Open an issue](../../issues).

## License

Licensed under the [Apache License 2.0](LICENSE).