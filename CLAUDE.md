# CLAUDE.md

@AGENTS.md

Hono + TypeScript app on Node.js. Follow the rules below for **all** code written in this repo.

## 1. Arrow functions only

Declare every function as a `const` arrow function. Do not use the `function` keyword.

```ts
// Good
const getUserById = async (id: string) => { ... }

// Bad
function getUserById(id: string) { ... }
```

- Use `export const` for named exports. Use `export default` only for `src/app.ts`.
- Give parameters and return values explicit types.

## 2. Reusable code (DRY)

- Never copy-paste logic. If the same behaviour is needed twice, extract it into a function and reuse it.
- Before writing a helper, search `src/shared/` and the module's own folder for an existing one.
- Put code used by **one** module in that module's `utils/`. Put code used by **two or more** modules in `src/shared/`.
- Keep functions small and single-purpose so they can be reused and tested.
- Do not repeat magic strings or numbers. Put them in a `constants` file.

## 3. Comments

Comment every function and every non-obvious block of logic so a new reader understands it.

- Put a short JSDoc block above every function: what it does, its params, and what it returns.
- Add inline comments for non-obvious steps (why, not what).
- Add a one-line comment at the top of each file saying what the file is for.

```ts
/**
 * Finds a user by id.
 * @param id - The user's unique id.
 * @returns The user, or null if none exists.
 */
export const getUserById = async (id: string): Promise<User | null> => {
  // Query by primary key; returns null when no row matches
  return userRepository.findById(id)
}
```

## 4. Folder structure (one folder per module)

Group code by feature (module), not by file type. Each module is self-contained.

```
src/
├── index.ts                 # starts the server (@hono/node-server)
├── app.ts                   # creates the Hono app and mounts module routes
├── modules/
│   └── <module-name>/       # e.g. users, auth, orders
│       ├── <name>.routes.ts      # route definitions only (URL -> controller)
│       ├── <name>.controller.ts  # handles request/response, calls the service
│       ├── <name>.service.ts     # business logic
│       ├── <name>.schema.ts      # request validation schemas
│       ├── <name>.types.ts       # types and interfaces for this module
│       ├── utils/                # helpers used only by this module
│       └── index.ts              # exports the module's router
└── shared/
    ├── middlewares/         # auth, error handling, logging
    ├── utils/               # helpers used by 2+ modules
    ├── constants/           # shared constants and enums
    ├── config/              # env and app configuration
    └── types/               # shared types
```

Layer rules:

- **routes** only map URLs to controllers. No logic.
- **controllers** read the request, call a service, return the response. No business logic.
- **services** hold business logic. They never touch `c` (the Hono context).
- A module must not import another module's internals. Share code through `src/shared/` or the other module's `index.ts`.
- `app.ts` only mounts each module's router, for example `app.route('/users', usersRouter)`.

## Conventions

- ESM with `NodeNext`: relative imports need the `.js` extension (`import app from './app.js'`).
- Use `import type` for type-only imports (`verbatimModuleSyntax` is on).
- Use `process.env.PORT` for the server port, not a hard-coded value.
- Check changes with `npm run build` and `npx hono routes src/app.ts`. Do not start the dev server.

<!-- TRIGGER.DEV SKILLS START -->
## Trigger.dev agent skills

This project has Trigger.dev agent skills installed in `.claude/skills/`. Before writing or changing Trigger.dev code (background tasks, scheduled tasks, realtime, or chat.agent AI agents), load the most relevant skill: `trigger-authoring-chat-agent`, `trigger-authoring-tasks`, `trigger-chat-agent-advanced`, `trigger-cost-savings`, `trigger-getting-started`, `trigger-realtime-and-frontend`.
<!-- TRIGGER.DEV SKILLS END -->
