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
- **Media Storage:** Cloudinary
- **Deployment:** Vercel (Frontend), Render (Backend)

---

## System Architecture & Workflow

1. **Authentication:** User authenticates via JWT; sessions are maintained securely.
2. **Account Linking:** Users authenticate social handles, which are linked through Zernio SDK/API.
3. **AI Generation:**
   - **Post Copy:** Users input prompts -> Google Gemini API generates structured text.
   - **Visuals:** The composer checks generated images against the original brief with Gemini when configured, then uploads accepted images to Cloudinary.
4. **Scheduling & Execution:** Posts scheduled by users are queued in MongoDB. Node-Cron periodically checks and triggers the Zernio API to publish live content.

---

## AI Composer setup

Keep `GEMINI_API_KEY` in `backend/.env` for captions and visual checks. Configure one of the following options in the same file and restart the backend with `npm run dev` from `backend/`. Keep provider credentials on the server.

| Image service | Settings | Behavior |
| --- | --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/guides/tools-image-generation/) | `OPENAI_API_KEY` | Uses GPT Image 2.5 Flare at high quality. The model can search the web for public references. API usage and searches can incur charges. |
| [Cloudflare Workers AI](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/) | `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with Workers AI access | Uses Gemini to plan the scene and FLUX.2 Klein 4B to generate it. Cloudflare provides a [daily free allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/). This path uses no web search. |

OpenAI takes priority when both are configured. Leaving both options blank keeps the existing Hugging Face and Gemini image services. A failed request to a selected provider leaves the caption available for retry. Regenerating an image keeps the previous one until the replacement succeeds.

When AI image is on, choose **Post + image** to generate both. Switching it on with a filled brief starts the request immediately. Switching it off before writing creates a caption-only workflow. The selected provider receives the brief and caption or a derived visual description. Gemini receives generated images for review when configured.
