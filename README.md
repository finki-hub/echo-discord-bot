# Echo Discord Bot

A Discord bot for answering frequently asked questions. Questions are managed in [Strapi](https://github.com/strapi/strapi), stored in PostgreSQL, and can include links (shown as buttons) and files.

| Command                     | Description                                                        |
| --------------------------- | ------------------------------------------------------------------ |
| `/ask`, `/faq`, `/question` | Answer a question, with autocomplete in Cyrillic and Latin script. |
| `/list`                     | List all questions.                                                |

## Setup

1. Download [`compose.prod.yaml`](compose.prod.yaml) as `compose.yaml` and [`.env.example`](.env.example) as `.env`.
2. Fill in `.env`. Replace every example secret, and keep `ENCRYPTION_KEY` unchanged once set.
3. Create `public/uploads`, writable by UID 1000.
4. Run `docker compose up -d`.
5. Create an administrator at `http://localhost:1337/admin` and publish questions there.

The Public role gets read access to questions on the first start, because the bot reads them without authentication.

## Development

On first run, also create an administrator, as in step 5 of the setup.

To run everything in Docker, copy `.env.example` to `.env` and run `docker compose up -d --build`. If Strapi does not pick up source changes, uncomment the `CHOKIDAR_*` variables in `.env`.

To run without Docker, you need Node.js 26 and PostgreSQL:

1. Put `TOKEN`, `APPLICATION_ID` and `STRAPI_URL` in `bot/.env`, and the other variables in `api/.env`. Use `localhost` instead of the Docker host names.
2. Run `npm ci` in both `api` and `bot`.
3. Run `npm run develop` in `api`, then `npm run dev` in `bot`.

Before committing, run `npm run lint` and `npm test` in `bot`, and `npm run build` in both. `npm test` in `api` needs a build and a PostgreSQL database named `strapi_test`.

## Upgrading

- **Strapi:** run `npx @strapi/upgrade minor` in `api`. Dependabot ignores `@strapi/*` so that the packages stay on the same version.
- **PostgreSQL:** a new major version cannot read the old `data` directory. Dump the database, move `data` away, upgrade, and restore the dump.

## License

[MIT](LICENSE)
