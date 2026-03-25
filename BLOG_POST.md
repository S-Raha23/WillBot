# How I Built WillBot: A Multi-Agent AI System That Manages Your Digital Life — and Executes Your Digital Will

*Built for the Auth0 for AI Agents — Authorized to Act Hackathon*

---

## The Problem Nobody Has Solved

More than 4 billion people have email accounts, cloud storage, and social profiles. When they die, those accounts don't. They sit orphaned — sometimes memorialized, sometimes hacked, always unplanned.

Digital estate planning is a $0 market with a trillion-dollar problem. Services like Google's Inactive Account Manager exist, but they're blunt instruments — delete everything or notify someone. There's no agent that *understands* what you have, *organizes* it while you're alive, and *executes* a thoughtful plan when the time comes.

That's what I built: **WillBot**.

---

## Why Auth0 Token Vault Was the Missing Piece

The hardest part of building an AI agent that touches your Gmail, Drive, and GitHub isn't the AI — it's the authorization. Specifically:

- How do you store OAuth tokens *securely* across days, weeks, years?
- How do you refresh them without user interaction?
- How do you prove to a user that their credentials are safe?
- How do you gate catastrophic actions behind real authentication?

Every previous attempt at "digital estate" tooling either stored raw tokens in a database (terrifying) or required the user to be present every time (useless for a posthumous system).

**Auth0 Token Vault solves all four problems simultaneously.**

When a user connects Google or GitHub, the OAuth token goes directly from the callback into Auth0's Token Vault via the Management API — it never touches our application database, never gets logged, and never gets serialized. Here's the actual pattern:

```typescript
// Google OAuth callback — token goes straight to Vault
await storeToken(auth0UserId, 'google', {
  access_token: tokenData.access_token,
  refresh_token: tokenData.refresh_token,
  expires_at: Date.now() + tokenData.expires_in * 1000,
})
```

And when an agent needs to act:

```typescript
// Agent fetches token from Vault at runtime — never stored in app
const tokenEntry = await retrieveToken(auth0UserId, 'google')
auth.setCredentials({ access_token: tokenEntry.access_token })
```

The agent uses the token in memory during execution, then it's gone. Nothing is persisted application-side. This is the architecture that makes a long-lived authorized agent *actually trustworthy*.

---

## The Multi-Agent Architecture

WillBot uses three specialized sub-agents coordinated by a Claude AI orchestrator:

**Orchestrator** (Claude Sonnet) receives a task, creates a JSON execution plan, and dispatches sub-agents in parallel via `Promise.allSettled`. This means a status report across Gmail, Drive, and GitHub takes the time of the *slowest* agent, not the *sum* of all agents.

**Gmail Agent** reads unread counts, labels, and important messages. In estate mode, it sends farewell emails and archives the inbox.

**Drive Agent** audits file counts, storage usage, and recent activity. In estate mode, it catalogs everything and prepares transfer to the designated heir.

**GitHub Agent** reports on repository activity and languages. In estate mode, it archives repos and creates a legacy README documenting the owner's work.

Each agent is fully isolated — they only receive their specific token, only perform their specific actions, and report structured results back to the orchestrator, which synthesizes a plain-English summary using Claude.

---

## Step-Up Authentication: The Key to High-Stakes Actions

The estate executor is the most dangerous feature in WillBot. It sends emails that can't be recalled. It transfers files that can't be un-transferred. It archives repos permanently.

Auth0's step-up authentication pattern is perfect for this. Before the estate executor runs, WillBot:

1. Forces the user to re-verify their identity via a challenge code
2. Issues a short-lived step-up token (expires in 5 minutes)
3. Passes that token through the API — the orchestrator validates it before dispatching agents
4. Any agent run without a valid step-up token for estate actions throws `STEP_UP_REQUIRED`

This creates a real permission boundary — not just a UI confirmation dialog, but a cryptographic gate that lives in the authorization layer where it belongs.

---

## What I Learned About Agent Authorization

Building WillBot taught me something that isn't obvious from reading about AI agents: **the authorization layer is the product**. The AI reasoning is almost the easy part. Knowing *what* to do is easy. Being *allowed* to do it — in a way the user actually trusts — is the hard part.

Token Vault changes the equation. Instead of asking "how do I safely store this credential," you ask "what should this agent be allowed to do, and for how long?" That's a much more productive design question.

For long-lived agents especially — the kind that operate over months and years, not just a single session — Auth0 Token Vault is the only architecture that makes sense. It's the difference between an agent that a user sets up and forgets, trusting it will behave correctly, versus an agent that requires constant babysitting and re-authorization.

WillBot is the first demonstration of that pattern applied to a problem that spans an entire human lifetime.

---

## Try It

- **Live demo:** [your-deployment-url]
- **Source code:** [your-github-repo]
- **Demo step-up code:** `WILLBOT-CONFIRM`

*Built with Next.js 14, Auth0 Token Vault, Claude Sonnet, Gmail API, Drive API, and GitHub REST API.*
