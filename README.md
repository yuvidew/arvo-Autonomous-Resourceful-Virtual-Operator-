# Arvo

Arvo is an AI assistant you chat with on **Telegram** and **iMessage**. Each person gets a private Linux computer in the cloud, live web access, and a conversation that remembers what was said before.

Ask it to research something, crunch a spreadsheet, write and run a script, or edit a file you send it. It does the work and replies in the same chat, attaching files when it has them.

## What it can do

- **Chat on two channels:** Telegram (private chats) and iMessage via [Linq](https://linqapp.com).
- **Remember the conversation:** one durable session per person, kept by Trigger.dev, so it carries across messages, deploys and channels.
- **Use its own computer:** a per-user [Daytona](https://www.daytona.io) sandbox with a shell (Python 3, internet), file read/write, and desktop control (screenshot, click, type). Files persist between messages.
- **Search the live web:** [Firecrawl](https://www.firecrawl.dev) for web search, page reading, and structured data such as prices, listings and availability.
- **Read attachments:** images and PDFs go straight to the model. Other files are saved to the sandbox for the agent to process.
- **Send files back:** finished files are posted into the chat.
- **Link accounts safely:** an unknown sender gets a sign-in link (Clerk device authorization). Once they approve it, their Telegram or iMessage identity is tied to their Clerk user. Nobody unlinked reaches the agent.

## How it works

```
Telegram / Linq ──► Hono server (Railway) ──► Trigger.dev webhook ──► chat agent (Claude)
                      │                                                 ├─ Daytona sandbox tools
                      │ unknown sender                                  └─ Firecrawl web tools
                      └─► link-account task (Clerk device flow) ──► Neon Postgres
```

1. The platform posts each message to the Hono server (`POST /telegram/webhook`, `POST /linq/webhook`). The server verifies the webhook secret or signature.
2. It looks up the sender in `channel_identifiers` (Neon Postgres, via Drizzle).
   - **Linked:** the message is tagged with the Clerk user id and forwarded to a Trigger.dev inbound webhook.
   - **Not linked:** a link task starts. It sends a sign-in link, waits without using compute until the user approves, then saves the link.
3. A Trigger.dev `chat.agent` handles the turn with Claude (`claude-sonnet-5-5`, through the Vercel AI SDK) and replies on the same channel. The session key is the Clerk user id.
4. Every channel shares one agent factory, so a person's sandbox and files follow them between Telegram and iMessage.

Linq also detects opt-out requests ("STOP", "please stop texting me") and handles them before they reach the agent.

## Tech stack

| Area | Tool |
| --- | --- |
| Web server | [Hono](https://hono.dev) on Node.js (`@hono/node-server`), TypeScript, ESM |
| Agent runtime | [Trigger.dev](https://trigger.dev) v4 (`chat.agent`, webhooks, tasks) |
| Model | Anthropic Claude via the Vercel AI SDK (`ai`, `@ai-sdk/anthropic`) |
| Database | [Neon](https://neon.com) Postgres with [Drizzle ORM](https://orm.drizzle.team) |
| Identity | [Clerk](https://clerk.com) (OAuth device authorization) |
| Sandbox | [Daytona](https://www.daytona.io) |
| Web data | [Firecrawl](https://www.firecrawl.dev) |
| iMessage | [Linq](https://linqapp.com) |
| Monitoring | [Sentry](https://sentry.io) (errors and tracing) |
| Hosting | [Railway](https://railway.com) for the server, Trigger.dev cloud for agents |

## Project structure

```
src/
├── index.ts                 # starts the server
├── app.ts                   # creates the Hono app, mounts module routers
├── instrument.ts            # Sentry init, preloaded before everything else
├── modules/
│   ├── telegram/            # Telegram webhook, routing, tools, Bot API helpers
│   ├── linq/                # iMessage webhook, opt-out handling, tools
│   ├── channels/            # shared agent factory, tools and account-linking flow
│   ├── channel-identifiers/ # platform identity <-> Clerk user storage
│   ├── clerk/               # device authorization and token polling
│   ├── daytona/             # sandbox lifecycle, shell/file/desktop tools
│   └── firecrawl/           # web search, page reading, data tools
├── trigger/                 # Trigger.dev tasks and chat agents
└── shared/                  # config, constants, DB client and schema, utils
```

Each module is self-contained and follows the same layering: `routes` map URLs to `controllers`, controllers call `services`, and services hold the business logic. See [CLAUDE.md](CLAUDE.md) for the full code conventions.

## Getting started

### Prerequisites

- A recent Node.js (the code uses `process.loadEnvFile()`, which needs Node 20.12 or newer)
- Accounts and keys for Neon, Trigger.dev, Anthropic, Clerk, Daytona and Firecrawl. Telegram and Linq are needed for whichever channels you want to run.

### Install

```bash
npm install
```

### Configure

Create a `.env` file in the project root (never commit it):

```bash
# Model
ANTHROPIC_API_KEY=
AI_MODEL=

# Database (Neon). The unpooled URL is used by drizzle-kit.
DATABASE_URL=
DATABASE_URL_UNPOOLED=

# Trigger.dev
TRIGGER_SECRET_KEY=

# Telegram
TELEGRAM_BOT_TOKEN=
TELEGRAM_BOT_USERNAME=
TELEGRAM_WEBHOOK_SECRET=          # checked by the Hono route
TRIGGER_TELEGRAM_WEBHOOK_SECRET=  # checked by the Trigger.dev endpoint
TRIGGER_TELEGRAM_WEBHOOK_URL=     # Trigger.dev endpoint the route forwards to

# Linq (iMessage)
LINQ_API_V3_API_KEY=
LINQ_WEBHOOK_SECRET=
TRIGGER_LINQ_WEBHOOK_SECRET=
TRIGGER_LINQ_WEBHOOK_URL=

# Clerk (account linking)
CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_OAUTH_ISSUSER=
CLERK_OAUTH_CLIENT_ID=
CLERK_OAUTH_CLIENT_SECRET=

# Sandbox and web
DAYTONA_API_KEY=
DAYTONA_API_URL=
FIRECRAWL_API_KEY=

# Monitoring (optional: Sentry stays off without it)
SENTRY_DSN=
```

Check the names against `src/modules/*/*.constants.ts` before deploying. The `.env` file is the source of truth for local runs.

### Set up the database

The project does not use migrations. Push the schema straight to Neon:

```bash
npm run db:push
```

### Run

```bash
npm run dev
```

The server listens on `http://localhost:3000` (or `$PORT`). To test real messages locally, expose it with a tunnel and register the URL as the Telegram or Linq webhook. The agents themselves run on Trigger.dev, so start the Trigger.dev dev server (`npx trigger.dev@latest dev`) too.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the server with tsx in watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build |
| `npm run db:push` | Sync the database with the Drizzle schema |
| `npm run db:studio` | Open Drizzle Studio |
| `npx hono routes src/app.ts` | List the registered routes |

## API routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Health check |
| `POST` | `/telegram/webhook` | Telegram updates (requires the secret header) |
| `POST` | `/linq/webhook` | Linq iMessage events (requires a valid signature) |

## Deployment

- **Server:** deploy to Railway. It supplies `PORT`, and `npm start` runs the compiled build with Sentry preloaded.
- **Agents and tasks:** deploy with the Trigger.dev CLI (`npx trigger.dev@latest deploy`). Task code lives in `src/trigger/`.
- **Environment variables:** when syncing `.env` to Railway, never push `TRIGGER_SECRET_KEY`. The local value is a dev key and must not replace the production one.

## Security notes

- Webhook secrets are compared in constant time, and Linq payloads are signature-checked.
- Only private chats with human senders are served. Groups, channels and bots are ignored.
- Message contents are never logged. Errors log only the reason.
- Bot tokens never enter the transcript. Attachments are stored as placeholder URLs and resolved only when the model needs the bytes.
- Each agent turn is capped at 30 model steps so one request cannot burn unbounded credits.
