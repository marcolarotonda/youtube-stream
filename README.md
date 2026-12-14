# youtube-stream

[![CI](https://github.com/marcolarotonda/youtube-stream/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/marcolarotonda/youtube-stream/actions/workflows/ci.yml)

Shared music of the [RPG Platform](https://github.com/marcolarotonda/rpg-platform): a user with the `youtube-stream-control` role plays a
YouTube track, and every player hears the same track at the same position, kept in sync with
Server-Sent Events.

Fastify. Port `3002`, routes under `/youtube_stream/v1`: `GET /playback` (current state),
`PUT /playback` (load a track, play, pause, seek, stop: `youtube-stream-control` only),
`GET /playback/stream` (SSE). Every request but `/health` and `/docs` needs an access token of auth-server, verified with
its public key (downloaded from `AUTH_SERVICE_URL` at startup). `/health` under the same
prefix; API documentation (Swagger UI) at `/docs`.

The playback state is kept in memory: one global session. The service already connects to its
database (`youtube_stream`, Drizzle ORM), whose schema is still empty: it is there for features
to come, such as the history of the searches.

## Running it

The whole platform runs from [rpg-platform](https://github.com/marcolarotonda/rpg-platform): `dev/start.sh` clones this project and
starts it in Docker with the others. See [dev/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/dev/README.md).

## Commands

| Command                                               |                                                                              |
| ----------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`                                         | server in watch mode (needs the variables of [`.env.example`](.env.example)) |
| `npm run test:run`                                    | tests                                                                        |
| `npm run lint`, `npm run format`, `npm run typecheck` |                                                                              |
| `npm run build`                                       | compiles to `dist/`                                                          |

## Image

The CI publishes `ghcr.io/marcolarotonda/rpg-youtube-stream` on every push to `main` (tags
`latest` and `sha-<commit>`). Deploy: [prod/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/prod/README.md).
