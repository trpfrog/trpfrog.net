<p align="center">
  <a href="https://trpfrog.net">
    <img alt="" src="https://res.cloudinary.com/trpfrog/image/upload/v1717325153/kawaii-with-outline.png" width="500" height="auto">
  </a>
</p>

<h1 align="center">trpfrog.net</h1>
<p align="center">
  A monorepo for my personal website, <a href="https://trpfrog.net">trpfrog.net</a>, built with Next.js and TypeScript.
</p>

![](./apps/trpfrog.net/public/images/screenshot.png)

## 🔐 Environment variables and deployment

1Password is the source of truth for secrets. Each app has `.tpl` files containing `op://` references, so no value is stored in the repository.

| File | Purpose |
| --- | --- |
| `apps/{trpfrog.net,admin}/env.dev.tpl`, `apps/dev-blog-server/.env.local.tpl`, `apps/image-generation/.dev.vars.tpl` | Local development (`Development` vault) |
| `apps/{trpfrog.net,admin}/env.prod.tpl`, `apps/image-generation/.prod.vars.tpl` | Worker Secrets (`Production` vault) |

```sh
vp run -r secrets:dev                            # writes .env, .env.local and .dev.vars, overwriting existing files
vp run --filter trpfrog.net secrets:push         # uploads Worker Secrets with `void secret sync`
```

trpfrog.net and admin run on Cloudflare Workers through Void (`void deploy --platform cloudflare`). Void reads only `.env`, so the templates are not named `.env.*`.

### Deployment

- Workers deploy on pushes to `main` that touch their sources (`deploy-*.yml`), or manually from the Actions tab.
- trpfrog.net renders pages, blog OG images and Markdown at build time and does not re-render them on request (no time-based ISR). Its content is updated by redeploying:
  - after `Deploy content-server` succeeds, for new and updated posts. Until that redeploy finishes, a new post is rendered on every request and has no OG image.
  - every day at 00:00 JST, for the age, the copyright year and the OGP of link cards.
  - from the Redeploy page of the admin app, which starts the workflow with `GITHUB_DEPLOY_TOKEN`.
- `deploy:prod` syncs the Worker Secrets first, so new code never runs without a key it needs, then builds with the `Production` vault loaded by `op run` and deploys.
- Pull requests from branches of this repository get a [Worker Preview](https://developers.cloudflare.com/workers/previews/) of trpfrog.net and admin (`preview-*.yml`), deployed with `cf previews deploy` and commented on the pull request. Closing the pull request deletes it. Previews do not inherit production secrets, so `deploy:preview` uploads the `Production` vault with each Preview.

### First-time setup

1. In 1Password, create a Login or Secure Note item named `trpfrog.net` in both the `Development` and `Production` vaults, with one field per key in the templates. `GITHUB_DEPLOY_TOKEN` is a fine-grained token for this repository with `Actions: Read and write`.
2. In the `Production` vault, create an item named `trpfrog.net-deploy` with these fields:
   - `CLOUDFLARE_API_TOKEN`: edit access to Workers Scripts, Workers KV Storage, Workers R2 Storage, D1, Workers Routes and the DNS of the zone, plus read access to Account Settings
   - `CLOUDFLARE_ACCOUNT_ID`
3. Create a 1Password Service Account with read-only access to the `Production` vault.
4. Create a GitHub Environment named `deploy`, limit its deployment branches to `main`, and add the Service Account token as the `OP_SERVICE_ACCOUNT_TOKEN` secret.
5. Create a GitHub Environment named `preview` without a branch limit and add the same `OP_SERVICE_ACCOUNT_TOKEN` secret. Pull request code runs with it, which is why forks and Dependabot get no Preview.
6. If syncing secrets fails because a Worker does not exist yet, deploy it once with `vp run deploy` (under `op run --env-file env.prod.tpl` for trpfrog.net) before running `deploy:prod`.

## 🧩 Technology Stack

- **Node.js**
- **TypeScript** with `better-typescript-lib`
- **Vite+** for linting, formatting, and testing
- **Tailwind CSS**
- **React** (with React Compiler)
- **pnpm**
- **Turborepo** for monorepo management
- **Valibot** for schema validation
- **ts-pattern** for pattern matching

### trpfrog.net

- **Next.js** APIs on **vinext** (Vite) for building the website
- **Void** on **Cloudflare Workers** for website hosting
- **CSS Modules** for *complex* styling
- **Vanilla Extract** for *more complex* styling
- **Hono** for BFF
- **Cloudinary** for image CDN
- **unified** (remark / rehype) for rendering blog articles from Markdown
- **OpenAI API** for resolving ambiguous URLs (`trpfrog.net/fuzzy`)
- **microCMS** for hosting draft articles
- ~~**PlanetScale** for database of Twitter archives~~
  - Due to the discontinuation of PlanetScale's hobby plan, we are planning to migrate to Cloudflare D1.

### trpfrog-diffusion (AI-powered TrpFrog Icon Generation)

- **Hono** for API endpoints
- **Cloudflare Workers** for hosting the API
- **OpenAI API** for generating prompt
- **Gemini API** for image generation (nano-banana)
- **Cloudflare Workers KV** for caching generated images
- **Cloudflare D1** for storing metadata of generated images
- **Drizzle ORM** for interacting with Cloudflare D1
- **Cloudflare R2** for storing generated images

### dev-blog-server

- **Hono** for API endpoints

### content-server

- **Hono** for API endpoints
- **Cloudflare Workers** for hosting the API

and so on...

## 🐤 Getting Started

First, install the dependencies:

```sh
pnpm install
```

Next, run the development server:

```sh
pnpm -w dev
```

Each app's dev server runs through [portless](https://github.com/vercel-labs/portless), so it gets a named URL instead of a fixed port. `pnpm -w dev` also starts the portless proxy on port 80; it needs no `sudo` and installs nothing. Where port 80 is not available without root (Linux by default), the proxy uses port 1355 and the URLs end in `:1355`.

| App                | Main checkout                      | Git worktree on branch `foo/bar`           |
| ------------------ | ---------------------------------- | ------------------------------------------ |
| `trpfrog.net`      | `http://trpfrog.localhost`         | `http://foo-bar.trpfrog.localhost`         |
| `admin`            | `http://admin.trpfrog.localhost`   | `http://foo-bar.admin.trpfrog.localhost`   |
| `image-generation` | `http://api.trpfrog.localhost`     | `http://foo-bar.api.trpfrog.localhost`     |
| `dev-blog-server`  | `http://md.trpfrog.localhost`      | `http://foo-bar.md.trpfrog.localhost`      |
| `content-server`   | `http://content.trpfrog.localhost` | `http://foo-bar.content.trpfrog.localhost` |

Apps find each other's URL from `PORTLESS_URL` (see `packages/constants/services.ts`), so servers in different worktrees run side by side. `pnpm exec portless list` shows the running URLs.

An app can still run alone without portless (`pnpm -w pack && pnpm --filter <app> dev:app`), but it then cannot reach the other apps.

Useful workspace commands:

```sh
pnpm -w build
pnpm -w test
pnpm -w lint-fix
pnpm -w type-check
pnpm -w typegen
```

This repository uses **Vite+** under the hood for linting, formatting, and tests. Running the workspace scripts above is the simplest way to use the configured toolchain.

## 🚗 Requirements

- Node.js 20.x
- pnpm 10.x

## 📦 Project Structure

We are using a monorepo. The package structure is as follows.

```
.
├── apps                    # Applications
│   ├── admin                 # Admin app
│   ├── content-server        # API server for content-related features
│   ├── dev-blog-server       # SSE server for editing blog posts
│   ├── image-generation      # API endpoints for trpfrog-diffusion
│   └── trpfrog.net           # Main website
├── packages                # Libraries
│   ├── config-typescript     # Shared TypeScript config
│   ├── constants             # Constants used by some packages
│   ├── posts                 # Utilities for posts
│   └── utils                 # Utilities used by some packages
├── posts/                  # Blog posts
│   └── *.md
├── README.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── turbo.json
└── vite.config.ts
```

## 💚 Contribution

**Welcome!** and thank you for your interest in contributing! Please keep the following in mind:

1. **No Major \*Content\* Changes or Additions**
   This is a personal site by @trpfrog. Major content changes or new additions that might alter the original intent of the website are not accepted.

2. **License Notice**
   This project may switch to the **MIT License** in the future. Contributions will follow the same license at that time.

3. **Improvements and Suggestions Welcome**
   Improvements, such as refactoring or typo fixes, are welcome through Pull Requests.
   We also welcome new content ideas and suggestions via Issues.

Thank you for your understanding and support!
