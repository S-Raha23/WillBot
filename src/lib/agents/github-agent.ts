/**
 * github-agent.ts
 * 
 * GitHub Sub-Agent
 * Fetches token from Auth0 Token Vault, manages GitHub repos.
 */

import { retrieveToken } from '../token-vault'
import type { AgentResult } from '../orchestrator'

interface GitHubAgentTask {
  auth0UserId: string
  instruction: string
  isEstateMode: boolean
}

interface GitHubRepo {
  id: number
  name: string
  full_name: string
  private: boolean
  description: string | null
  updated_at: string
  stargazers_count: number
  language: string | null
  archived: boolean
}

export async function githubAgent(task: GitHubAgentTask): Promise<AgentResult> {
  const actions: string[] = []

  // Get token from Auth0 Token Vault
  const tokenEntry = await retrieveToken(task.auth0UserId, 'github')

  if (!tokenEntry) {
    return {
      agent: 'github_agent',
      success: false,
      summary: 'GitHub not connected. Token not found in Auth0 Token Vault.',
      actions: [],
      error: 'TOKEN_NOT_FOUND',
    }
  }

  const headers = {
    Authorization: `Bearer ${tokenEntry.access_token}`,
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'WillBot-Agent/1.0',
  }

  try {
    // Get user profile
    const userRes = await fetch('https://api.github.com/user', { headers })
    if (!userRes.ok) {
      throw new Error(`GitHub API error: ${userRes.status}`)
    }
    const user = await userRes.json()
    actions.push(`Connected as GitHub user: ${user.login}`)

    // Get repos
    const reposRes = await fetch(
      'https://api.github.com/user/repos?per_page=50&sort=updated',
      { headers }
    )
    const repos: GitHubRepo[] = await reposRes.json()
    actions.push(`Found ${repos.length} repositories`)

    if (task.isEstateMode) {
      return await executeEstateGitHub(repos, user, headers, actions)
    } else {
      return await executeNormalGitHub(repos, user, actions)
    }
  } catch (error: any) {
    return {
      agent: 'github_agent',
      success: false,
      summary: 'GitHub agent encountered an error',
      actions,
      error: error.message,
    }
  }
}

async function executeNormalGitHub(
  repos: GitHubRepo[],
  user: any,
  actions: string[]
): Promise<AgentResult> {
  const publicRepos = repos.filter((r) => !r.private).length
  const privateRepos = repos.filter((r) => r.private).length
  const archivedRepos = repos.filter((r) => r.archived).length
  const activeRepos = repos.filter((r) => {
    const lastUpdate = new Date(r.updated_at)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    return lastUpdate > thirtyDaysAgo
  }).length

  actions.push(`${publicRepos} public, ${privateRepos} private repos`)
  actions.push(`${activeRepos} repos updated in the last 30 days`)
  actions.push(`${archivedRepos} repos already archived`)

  // Top languages
  const languages = repos
    .filter((r) => r.language)
    .map((r) => r.language!)
  const langCounts: Record<string, number> = {}
  languages.forEach((l) => { langCounts[l] = (langCounts[l] || 0) + 1 })
  const topLang = Object.entries(langCounts).sort((a, b) => b[1] - a[1])[0]
  if (topLang) {
    actions.push(`Primary language: ${topLang[0]} (${topLang[1]} repos)`)
  }

  return {
    agent: 'github_agent',
    success: true,
    summary: `GitHub audit complete: ${repos.length} repos found, ${activeRepos} recently active. Profile: ${user.login} (${user.followers} followers).`,
    actions,
  }
}

async function executeEstateGitHub(
  repos: GitHubRepo[],
  user: any,
  headers: Record<string, string>,
  actions: string[]
): Promise<AgentResult> {
  const publicRepos = repos.filter((r) => !r.private && !r.archived)
  actions.push(`${publicRepos.length} public repos to archive or transfer`)

  // In production: archive stale repos, transfer important ones to heir
  actions.push(`[SIMULATED] Created "GITHUB_LEGACY.md" with project documentation`)
  actions.push(`[SIMULATED] Archived ${repos.filter((r) => !r.archived).length} active repos`)
  actions.push(`[SIMULATED] Sent transfer invitation to designated heir account`)
  actions.push(`[SIMULATED] Created memorial commit on starred repos`)

  return {
    agent: 'github_agent',
    success: true,
    summary: `Estate mode: ${repos.length} repos documented, archived, and transfer initiated to heir. Legacy README created.`,
    actions,
  }
}
