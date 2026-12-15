# Postly

Postly is a social media composer and scheduler. Draft captions and images, connect social accounts through Zernio, and track scheduled and published posts from one dashboard. The current interface supports Instagram, Facebook, LinkedIn, and X.

## Demo

![Postly Demo](frontend/public/postly.gif)

[Download Demo](frontend/public/postly.mp4)

## Run locally

Use Node.js **22.13 or later on the Node 22 release line**, or Node.js **24 LTS**, with npm. You'll also need a MongoDB database and a Zernio API key. MongoDB Atlas works for this setup. For self-hosted MongoDB, use a replica set because account sync uses transactions.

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

Open the URL printed by Vite, usually `http://localhost:5173`. The API defaults to `http://localhost:3000`. If Vite uses a different port, update `CLIENT_URL` to match and restart the backend. If you change the API URL, set `VITE_API_BASE_URL` in `frontend/.env.local` and restart Vite.

## Environment variables and API keys

Keep API keys, database credentials, and the JWT signing secret in `backend/.env` or your backend host's environment settings. The frontend only needs the public API base URL.

| Variable | When to set it | Where it comes from |
| --- | --- | --- |
| `MONGO_URI` | Required for the backend | MongoDB connection string from [Atlas Connect](https://www.mongodb.com/docs/atlas/driver-connection/) or your own replica set. Include your database name and allow connections from the API host. |
| `JWT_SECRET` | Required for login | Generate a random signing secret locally with `openssl rand -hex 32`. |
| `ZERNIO_API_KEY` | Required for the backend | Create an API key with read and write access in the Zernio workspace used by Postly. The integration creates profiles, connects social accounts, uploads media, and publishes posts. [Zernio documentation](https://docs.zernio.com/) |
| `GEMINI_API_KEY` | Required for AI captions. Also enables image planning and review, and can generate images if the key has access to the image model. | Create a Gemini API key in [Google AI Studio](https://ai.google.dev/gemini-api/docs/api-key). Manual scheduling works without it. |
| `PORT` | Optional backend setting | Defaults to `3000`. On a hosting service, use the port supplied by the host. |
| `CLIENT_URL` | Set when the frontend uses a different origin | Defaults to `http://localhost:5173`. Use the exact frontend origin without a trailing slash. |
| `VITE_API_BASE_URL` | Frontend setting for a non-default API URL | Defaults to `http://localhost:3000`. Set it to the API origin without an `/api` suffix. |

Zernio handles the social authorization flow, so Postly doesn't require individual Instagram, Facebook, LinkedIn, or X API keys. Cloudinary credentials aren't needed for new uploads. Existing drafts with a public media URL can still use it.

## Image providers and alternatives

Set the optional provider credentials in `backend/.env` and restart the backend. Leave credentials for unused providers blank. The image provider selection is separate from caption generation, which uses Gemini.

| Provider | Backend settings | What Postly uses |
| --- | --- | --- |
| OpenAI | `OPENAI_API_KEY` | Image generation through the Responses API, with web search available for public references. Requires access to the configured OpenAI models. [API keys](https://developers.openai.com/api/docs/guides/api-keys) · [Image generation](https://developers.openai.com/api/docs/guides/tools-image-generation) |
| Cloudflare Workers AI | `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` | FLUX.2 Klein 4B. Use the account ID and a Workers AI REST API token scoped to that account. [Cloudflare setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) |
| Hugging Face | `HF_TOKEN` or its alias `HUGGINGFACE_API_KEY` | FLUX.1 Schnell through Hugging Face Inference Providers and fal.ai. Use a Hugging Face token with the **Make calls to Inference Providers** permission. [Hugging Face setup](https://huggingface.co/docs/inference-providers/en/index) |
| Google Gemini | `GEMINI_API_KEY` | Uses the same key as captions. Image generation requires access to the configured Gemini image model and available quota. [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key) |
| NVIDIA Cosmos trial | `NVIDIA_API_KEY`, `NODE_ENV=development`, and `NVIDIA_IMAGE_TRIAL=true` | Opt-in local trial using Cosmos 3 Nano. Check that your NVIDIA key can access the hosted model. [NVIDIA API reference](https://build.nvidia.com/nvidia/cosmos3-nano/apireference) |

With NVIDIA trial mode off, Postly selects **OpenAI**, then **Cloudflare**, then **Hugging Face**, then **Gemini**, based on which credentials are configured. OpenAI and Cloudflare are treated as explicitly selected providers. If either is selected and fails, the draft stays available for retry. If Hugging Face fails, Postly can try Gemini.

When NVIDIA trial mode is on, Postly tries NVIDIA first. If NVIDIA is unavailable, rate limited, or takes more than 15 seconds, Postly tries Cloudflare when both Cloudflare settings are configured. An NVIDIA authentication error or rejected brief stops the image attempt.

For a simple configuration, start with Gemini for captions and enable either Gemini image generation or Cloudflare for images. You can also turn off **AI image** and generate captions only.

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
