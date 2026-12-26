# ![EcoPaw](.github/cover.svg)

[![EcoPaw checks](https://github.com/jialePi/pet/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/jialePi/pet/actions/workflows/checks.yml)

**[Open EcoPaw](https://pet-food-waste.jialepi-apps.workers.dev/)** · [Run locally](#run-locally) · [开发手册](docs/development/README.md) · [What's new](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

EcoPaw is a virtual pet that helps you decide what to buy and what to eat first. Check a shopping list against your pantry, then use, freeze or share food before it goes to waste.

## Try a shopping list

Open **Check shopping list** on the dashboard. Paste the following into **Check & Add** and select **Check list**.

```text
spinach
2 bags rice
ice cream
```

In the sample pantry, choose **Skip purchase** for spinach or **Reduce quantity** for rice. Open **Impact** to see how your choice affected the estimate. Checking a date alone does not count as saving food.

Use **Show QR** to open the same site on a phone. Each browser keeps its own pantry and pet. The QR code shares only the URL.

> **Food safety** · Suggested dates help you plan. Follow storage instructions, packaging and local food safety guidance before deciding whether to eat something.

## Run locally

Use Node.js 24 and npm. Open the address Vite prints in the terminal.

```sh
npm ci
npm run dev
```

| Mode | How to try it | What runs |
| --- | --- | --- |
| Local demo | `npm run dev` | Simulated recognition and local planning. No API key needed. |
| Local Worker | `npm run dev:cloudflare` | React build and Worker routes served together. |
| Hosted app | [Production](https://pet-food-waste.jialepi-apps.workers.dev/) · [Health](https://pet-food-waste.jialepi-apps.workers.dev/api/health) | Cloudflare Workers serves the app and optional AI endpoints. |

In the hosted app, choose Google AI or OpenAI under **AI** to use your own key. It stays in browser session storage and accompanies AI requests to the Worker. Those requests can send food details or photos to the selected provider and may incur charges. Keep credentials out of source control and `VITE_*` variables.

## Test and deploy

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run build:cloudflare
```

[GitHub checks](.github/workflows/checks.yml) test this fork. [Upstream sync](.github/workflows/sync-upstream.yml) merges changes from [Richardafcs/pet](https://github.com/Richardafcs/pet). Cloudflare Workers Builds deploys `main` independently. Confirm deployment in the commit checks and inspect the health endpoint before treating a build as live.

[Project documentation](docs/README.md) · [Storage](docs/development/STATE_AND_STORAGE.md) · [Deployment](docs/development/DEPLOYMENT.md) · [Static QR demo](docs/QR_DEMO_DEPLOYMENT.md) · [Apache 2.0](LICENSE)
