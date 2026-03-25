# WillBot 🤖📜

> **Your AI-powered Digital Life Manager & Estate Executor**  
> Built for the *Auth0 for AI Agents — Authorized to Act Hackathon*

WillBot is a multi-agent AI system that manages your digital life across Gmail, Google Drive, and GitHub daily — and executes your **digital will** when the time comes. All OAuth credentials are stored exclusively in **Auth0 Token Vault**. No raw tokens ever touch WillBot's servers.

---

## Architecture Overview

```
User (Browser)
      │
      ▼
Next.js App (Auth0 Session)
      │
      ▼
Orchestrator Agent (Claude AI)
  ├── Plans the task
  ├── Dispatches sub-agents in parallel
  └── Assembles final summary
      │
      ├──► Gmail Agent ──► Auth0 Token Vault ──► Google OAuth Token ──► Gmail API
      ├──► Drive Agent ──► Auth0 Token Vault ──► Google OAuth Token ──► Drive API
      └──► GitHub Agent ─► Auth0 Token Vault ──► GitHub OAuth Token ──► GitHub API

High-Stakes Actions (Estate Executor):
      │
      ▼
Step-Up Authentication (Auth0)
      │
      ▼ (only after verified)
Estate Executor with full agent permissions
```

**Key Security Property:** Agents never receive raw tokens. They call `retrieveToken(userId, service)` which goes to Auth0 → returns token → used in-memory → never logged.

---

## Prerequisites

- Node.js 18+
- An Auth0 account (free tier is fine)
- A Google Cloud Console project
- A GitHub account (for OAuth app)
- An Anthropic API key

---

## Step 1 — Auth0 Setup

### 1.1 Create a Regular Web Application

1. Go to [Auth0 Dashboard](https://manage.auth0.com) → **Applications** → **Create Application**
2. Choose **Regular Web Application**, name it `WillBot`
3. In **Settings**, note your:
   - **Domain** (e.g. `dev-abc123.us.auth0.com`)
   - **Client ID**
   - **Client Secret**
4. Under **Allowed Callback URLs**, add:
   ```
   http://localhost:3000/api/auth/callback
   ```
5. Under **Allowed Logout URLs**, add:
   ```
   http://localhost:3000
   ```
6. Under **Allowed Web Origins**, add:
   ```
   http://localhost:3000
   ```
7. **Save Changes**

### 1.2 Create a Machine-to-Machine Application (for Token Vault)

1. **Applications** → **Create Application** → **Machine to Machine**
2. Name it `WillBot Management API`
3. Authorize it for the **Auth0 Management API**
4. Grant these scopes:
   - `read:users`
   - `update:users`
   - `read:users_app_metadata`
   - `update:users_app_metadata`
5. Note the **Client ID** and **Client Secret** of this M2M app

### 1.3 Enable Token Vault (Auth0 for AI Agents)

1. In Auth0 Dashboard → **Actions** → **Token Vault** (or find it under AI Agents)
2. Enable Token Vault for your tenant
3. This allows storing third-party OAuth tokens per user in Auth0's secure storage

---

## Step 2 — Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Enable these APIs:
   - **Gmail API** (search "Gmail API" → Enable)
   - **Google Drive API** (search "Drive API" → Enable)
4. Go to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Name: `WillBot`
7. Authorized redirect URIs: `http://localhost:3000/api/services/callback/google`
8. Note your **Client ID** and **Client Secret**
9. Go to **APIs & Services** → **OAuth consent screen**:
   - User type: **External** (for testing)
   - Fill in app name: `WillBot`
   - Add your email as a test user
   - Scopes: add `gmail.readonly`, `gmail.send`, `gmail.labels`, `drive.readonly`, `drive.file`

---

## Step 3 — GitHub OAuth Setup

1. Go to GitHub → **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth App**
2. Fill in:
   - Application name: `WillBot`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/services/callback/github`
3. Click **Register application**
4. Note your **Client ID**
5. Click **Generate a new client secret** — note the **Client Secret**

---

## Step 4 — Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an API key
3. Note it for your `.env.local`

---

## Step 5 — Environment Setup

```bash
# Clone and install
git clone <your-repo>
cd willbot
npm install

# Copy environment template
cp .env.local.example .env.local
```

Now edit `.env.local` with your actual values:

```env
# Auth0 (Regular Web App)
AUTH0_SECRET='<run: openssl rand -base64 32>'
AUTH0_BASE_URL='http://localhost:3000'
AUTH0_ISSUER_BASE_URL='https://YOUR_DOMAIN.us.auth0.com'
AUTH0_CLIENT_ID='YOUR_REGULAR_WEB_APP_CLIENT_ID'
AUTH0_CLIENT_SECRET='YOUR_REGULAR_WEB_APP_CLIENT_SECRET'

# Auth0 Management API (M2M App)
AUTH0_MGMT_CLIENT_ID='YOUR_M2M_CLIENT_ID'
AUTH0_MGMT_CLIENT_SECRET='YOUR_M2M_CLIENT_SECRET'
AUTH0_DOMAIN='YOUR_DOMAIN.us.auth0.com'

# Anthropic
ANTHROPIC_API_KEY='sk-ant-...'

# Google
GOOGLE_CLIENT_ID='YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com'
GOOGLE_CLIENT_SECRET='GOCSPX-...'

# GitHub
GITHUB_CLIENT_ID='YOUR_GITHUB_CLIENT_ID'
GITHUB_CLIENT_SECRET='YOUR_GITHUB_CLIENT_SECRET'

# App
NEXT_PUBLIC_APP_URL='http://localhost:3000'
```

---

## Step 6 — Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## How to Use

### Normal Mode (Daily Life Management)
1. Sign in with Auth0
2. Go to **Vault & Permissions** → Connect Google and GitHub
3. Go to **Run Agents** → Select "Daily Organize" or "Status Report"
4. Click **Run Agents** — Claude orchestrates all sub-agents in parallel
5. See results per agent with specific actions taken

### Estate Executor Mode
1. Go to the **Estate Executor** tab
2. Click "Execute Digital Will"
3. Read the warning and confirm
4. Enter the step-up verification code (demo: `WILLBOT-CONFIRM`)
5. Click "Execute Digital Will Now"
6. Watch agents archive, transfer, and notify across all services

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                     # Landing page
│   ├── layout.tsx                   # Root layout with Auth0 provider
│   ├── globals.css                  # Design system styles
│   ├── dashboard/
│   │   └── page.tsx                 # Main dashboard
│   └── api/
│       ├── auth/[auth0]/route.ts    # Auth0 login/logout/callback
│       ├── agent/run/route.ts       # Run orchestrator
│       ├── services/
│       │   ├── connect/route.ts     # Initiate OAuth flow
│       │   ├── callback/
│       │   │   ├── google/route.ts  # Google OAuth → Token Vault
│       │   │   └── github/route.ts  # GitHub OAuth → Token Vault
│       │   ├── list/route.ts        # List vault contents
│       │   └── disconnect/route.ts  # Revoke tokens
│       ├── step-up/route.ts         # Step-up authentication
│       └── trigger/route.ts         # Trusted contact trigger
├── lib/
│   ├── token-vault.ts              # Auth0 Token Vault integration ⭐
│   ├── orchestrator.ts             # Master AI orchestrator
│   └── agents/
│       ├── gmail-agent.ts          # Gmail sub-agent
│       ├── drive-agent.ts          # Drive sub-agent
│       └── github-agent.ts         # GitHub sub-agent
└── components/
    ├── AgentRunner.tsx             # Run agents UI
    ├── PermissionsVault.tsx        # Token vault dashboard
    ├── EstateExecutor.tsx          # Estate execution flow
    └── ServiceCard.tsx             # Service connection card
```

---

## Security Model

| Concern | How WillBot handles it |
|---|---|
| Raw OAuth tokens | Stored only in Auth0 Token Vault, never in WillBot DB |
| Token logging | Tokens retrieved at runtime, never console.log'd |
| Estate execution | Requires Auth0 step-up authentication |
| Trusted contact trigger | Requires pre-shared token + 48h review period |
| Scope minimization | Only requests scopes needed per service |
| Token revocation | One-click revoke per service or all at once |

---

## Demo Codes (Hackathon)

- **Step-up verification code:** `WILLBOT-CONFIRM`
- **Trusted contact trigger token format:** starts with `tc_`

---

## Built With

- **Next.js 14** — App Router, Server Components
- **Auth0 NextJS SDK** — Authentication + session management
- **Auth0 Token Vault** — Secure OAuth token storage ⭐ (hackathon requirement)
- **Anthropic Claude** — Multi-agent orchestration
- **Google APIs** — Gmail + Drive sub-agents
- **GitHub REST API** — GitHub sub-agent
- **Tailwind CSS** — Styling

---

*Built for the Auth0 for AI Agents — Authorized to Act Hackathon*
