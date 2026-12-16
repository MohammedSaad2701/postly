# Postly

Postly is a social media composer and scheduler. Draft captions and images, connect social accounts through Zernio, and track scheduled and published posts from one dashboard. The current interface supports Instagram, Facebook, LinkedIn, and X.

## Demo

![Postly Demo](frontend/public/postly.gif)

[Download Demo](frontend/public/postly.mp4)

## Run locally

Use Node.js **22.13 or later on the Node 22 release line**, or Node.js **24 LTS**, with npm.

From the repository root, install the backend dependencies and copy the [environment template](backend/.env.example). Run the copy command only when setting up a new environment.

```sh
cd backend
npm ci
cp .env.example .env
```

Fill in `backend/.env`, then start the API from `backend/`.

```sh
npm run dev
```

From the repository root in a second terminal, start the frontend.

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. The API defaults to `http://localhost:3000`.

## Configure the backend

Set these values in `backend/.env`, or in your backend host's environment settings. Restart the backend after changing them.

### Database and sign-in

- `MONGO_URI` connects Postly to the database where it stores users, linked accounts, drafts, and scheduled posts. Use the connection string from an Atlas free cluster or a self-hosted replica set. Include your database name and allow connections from the backend host. Account sync uses transactions, which require a replica set for self-hosted MongoDB. [Atlas free cluster setup](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) · [Connection strings](https://www.mongodb.com/docs/atlas/driver-connection/)
- `JWT_SECRET` signs the tokens Postly issues when users register or sign in. Generate it locally with `openssl rand -hex 32`.

### Social accounts and publishing

- `ZERNIO_API_KEY` lets Postly link social accounts, upload media, and publish scheduled posts through Zernio. Create one read/write key in your Zernio workspace. Zernio handles authorization for each social platform. [Zernio API setup](https://docs.zernio.com/)

Zernio also hosts images uploaded when you schedule a post. The Cloudinary configuration in the repository is unused, so you can leave Cloudinary credentials unset.

Zernio includes API access and two connected social accounts for free. Publishing to X incurs separate per-request charges. [Zernio pricing](https://docs.zernio.com/pricing)

### AI captions and images

- `GEMINI_API_KEY` is required for AI-generated captions. When configured, Postly also uses Gemini 3.1 Flash-Lite for image prompt preparation and relevance checks. Flash-Lite has a free API tier. [Get a Gemini API key](https://ai.google.dev/gemini-api/docs/api-key) · [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite)
- `CLOUDFLARE_ACCOUNT_ID` identifies your Cloudflare account, and `CLOUDFLARE_API_TOKEN` authorizes Workers AI requests for that account. Set both to generate images with FLUX.2 Klein 4B within the Workers AI free daily allowance. Gemini's own image generation model requires billing. [Create a Workers AI token](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) · [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Gemini image pricing](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-image)
- `HF_TOKEN` or `HUGGINGFACE_API_KEY` enables FLUX.1 Schnell through Hugging Face. To use this provider, leave the Cloudflare credentials and `OPENAI_API_KEY` unset and the NVIDIA trial disabled.

For captions only, set the Gemini key and turn off **AI image** in the composer. For manual scheduling, leave all AI credentials blank and write posts in **Scheduler**.

#### Local NVIDIA Cosmos image trial

Set these variables in `backend/.env` to try NVIDIA Cosmos as the first image provider during local development.

```dotenv
NODE_ENV=development
NVIDIA_IMAGE_TRIAL=true
NVIDIA_API_KEY=
```

Fill in `NVIDIA_API_KEY` and restart the backend. If NVIDIA is temporarily unavailable and both Cloudflare variables are set, Postly retries image generation through Cloudflare. The trial is active only when `NODE_ENV=development`.

### Custom local URLs

- `PORT` changes the backend's listening port from the default of `3000`.
- `CLIENT_URL` sets the frontend origin allowed by the backend. It defaults to `http://localhost:5173`. If Vite picks another port, set this to the exact frontend origin without a trailing slash.
- `VITE_API_BASE_URL` tells the frontend where to send API requests. For a custom API URL, set it in `frontend/.env.local` and restart Vite. It defaults to `http://localhost:3000`. Use the API origin without an `/api` suffix.

## Scheduling and deployment

1. Open **Accounts** and connect the social accounts you want to publish to.
2. Create a draft in **AI Composer**, or compose directly in **Scheduler**. The composer saves the draft before requesting its image.
3. Select the platforms, date, and time, then click **Schedule Post**. Postly uploads new media to Zernio at this point. The date and time are interpreted in your browser's local time zone.
4. The backend checks for due posts once a minute and publishes through Zernio. Keep the backend running so scheduled posts can publish. The dashboard refreshes counts while it is open and when you return to the tab.

The frontend can run on a static host such as Vercel. Use `frontend/` as the root, `npm run build` as the build command, and `dist/` as the output. Deploy `backend/` as a persistent Node.js service with `npm start`. Set `CLIENT_URL` on the backend and `VITE_API_BASE_URL` on the frontend to their respective frontend and API URLs. Rebuild the frontend after changing `VITE_API_BASE_URL`.

## Checks

From the repository root, run each group in a separate terminal.

```sh
cd backend
npm run build
node --import tsx --test tests/*.test.mjs
```

```sh
cd frontend
npm run build
npm run lint
```
