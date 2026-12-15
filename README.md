# postly — Social Media Automation & AI Content Platform (MERN SaaS)

An enterprise-grade, full-stack AI SaaS application designed to streamline social media management. The platform enables users to connect multiple social accounts, generate AI-driven text and high-quality image assets, and schedule multi-channel posts through a unified interface.

Live Demo: 

---

## Core Features

- **Multi-Platform Account Management:** Seamlessly link and manage LinkedIn, Twitter/X, and YouTube accounts via Zernio API integration.
- **AI-Powered Text Generation:** Leverage Google Gemini models to craft tailored, high-converting social media posts and strategy outlines.
- **AI Image Generation:** Generate images from the brief and caption and save them with the post.
- **Automated Content Scheduler:** Background job execution via Node-Cron to schedule and automatically publish posts at designated times.
- **Analytics & Management Dashboard:** Interactive interface to track active integrations, post queues, and account status.
- **Secure Authentication:** JWT-based user authentication with encrypted password handling (Bcrypt).

---

## Tech Stack

### Frontend
- **Framework:** React.js (TypeScript, Vite)
- **Styling:** Tailwind CSS
- **State & HTTP:** Axios
- **UI Components:** Lucide Icons

### Backend & Database
- **Runtime & Framework:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose ORM
- **Task Scheduling:** Node-Cron
- **Security:** JSON Web Tokens (JWT), Bcrypt.js, CORS

### Integrations & Services
- **Text AI:** Google Gemini API
- **Visual AI:** OpenAI, Cloudflare Workers AI, Hugging Face or Gemini
- **Social Automation:** Zernio API
- **Media Storage:** Postly drafts and Zernio uploads
- **Deployment:** Vercel (Frontend), Render (Backend)

---

## System Architecture & Workflow

1. **Authentication:** User authenticates via JWT; sessions are maintained securely.
2. **Account Linking:** Users authenticate social handles, which are linked through Zernio SDK/API.
3. **AI Generation:**
   - **Post Copy:** Users input prompts -> Google Gemini API generates structured text.
   - **Visuals:** The composer asks Gemini to check generated images against the original brief when configured. If the review takes longer than eight seconds, the composer can save the generated image without a relevance verdict.
4. **Scheduling & Execution:** Postly uploads new media to Zernio when the user schedules the post and queues it in MongoDB. Node-Cron refreshes older uploads when needed and publishes through Zernio at the selected time.

---

## AI Composer setup

Keep `GEMINI_API_KEY` in `backend/.env` for captions and visual checks. Configure one of the following options in the same file and restart the backend with `npm run dev` from `backend/`. Keep provider credentials on the server.

| Image service | Settings | Behavior |
| --- | --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/guides/tools-image-generation/) | `OPENAI_API_KEY` | Uses GPT Image 2.5 Flare at high quality. The model can search the web for public references. API usage and searches can incur charges. |
| [Cloudflare Workers AI](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/) | `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with Workers AI access | Uses Gemini to plan the scene and FLUX.2 Klein 4B to generate it. Cloudflare provides a [daily free allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/). This path uses no web search. |

OpenAI takes priority when both are configured. Leaving both options blank keeps the existing Hugging Face and Gemini image services. A failed request to a selected provider leaves the caption available for retry. Regenerating an image keeps the previous one until the replacement succeeds.

For local evaluation of [NVIDIA Cosmos 3 Nano](https://build.nvidia.com/nvidia/cosmos3-nano/apireference), set `NODE_ENV=development`, `NVIDIA_IMAGE_TRIAL=true` and `NVIDIA_API_KEY` in `backend/.env`, then restart the backend. This gives NVIDIA priority over OpenAI. When both Cloudflare settings are present, the composer falls back to Cloudflare if NVIDIA is unavailable, rate limited or takes longer than 15 seconds. Image generation and review share a 45-second deadline. Check the backend log for the provider and fallback reason. Authentication failures and rejected briefs stop generation. Use nonconfidential test briefs for the trial.

When AI image is on, choose **Post + image** to generate both. Switching it on with a filled brief starts the request immediately. Switching it off before writing creates a caption-only workflow. The selected provider receives the brief and caption or a derived visual description. Gemini receives generated images for review when configured.
