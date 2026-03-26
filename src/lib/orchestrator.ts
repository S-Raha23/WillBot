/**
 * orchestrator.ts
 *
 * The Master Orchestrator Agent.
 * Uses Gemini to decide what sub-agents to invoke,
 * passes Auth0 Token Vault credentials safely,
 * and assembles the final result.
 *
 * Architecture:
 *   User Request
 *       ↓
 *   Orchestrator (this file) — Gemini decides the plan
 *       ↓
 *   Sub-Agents: gmail-agent, drive-agent, github-agent
 *       ↓
 *   Each agent fetches its token from Auth0 Token Vault
 *       ↓
 *   Results assembled & returned
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { gmailAgent } from './agents/gmail-agent'
import { driveAgent } from './agents/drive-agent'
import { githubAgent } from './agents/github-agent'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
const model = genAI.getGenerativeModel({ model: 'gemini-pro' })

export type TaskType =
  | 'daily_organize'
  | 'estate_executor'
  | 'status_report'
  | 'custom'

export interface OrchestratorTask {
  type: TaskType
  auth0UserId: string
  instruction?: string
  isStepUpVerified?: boolean
}

export interface AgentResult {
  agent: string
  success: boolean
  summary: string
  actions: string[]
  error?: string
}

export interface OrchestratorResult {
  success: boolean
  plan: string
  results: AgentResult[]
  overallSummary: string
}

export async function runOrchestrator(
  task: OrchestratorTask
): Promise<OrchestratorResult> {

  // SAFETY CHECK: Estate execution requires step-up auth
  if (task.type === 'estate_executor' && !task.isStepUpVerified) {
    throw new Error('STEP_UP_REQUIRED: Estate executor requires step-up authentication')
  }

  // Step 1: Ask Gemini to create an execution plan
  const planResponse = await model.generateContent(
    `You are the WillBot Orchestrator. You coordinate sub-agents that manage a user's digital life.

Available sub-agents:
- gmail_agent: Can read emails, send emails, archive old emails, create labels, find important messages
- drive_agent: Can list files, organize folders, find old files, create summary documents
- github_agent: Can list repos, archive repos, create README files, check recent activity

Your job is to create a JSON execution plan. Respond ONLY with valid JSON like:
{
  "plan_summary": "Brief description of what you will do",
  "agents_to_invoke": ["gmail_agent", "drive_agent"],
  "gmail_instruction": "Specific instruction for gmail agent",
  "drive_instruction": "Specific instruction for drive agent",
  "github_instruction": "Specific instruction for github agent"
}

Only include agents that are needed for the task.

Task type: ${task.type}
${task.instruction ? `User instruction: ${task.instruction}` : ''}
${task.type === 'estate_executor' ? 'ESTATE EXECUTOR MODE: This is the final digital will execution. Be thorough.' : ''}
${task.type === 'daily_organize' ? 'DAILY ORGANIZE: Routine cleanup, labeling, and organization.' : ''}
${task.type === 'status_report' ? 'STATUS REPORT: Summarize recent activity across all connected services.' : ''}

Create an execution plan.`
  )

  let plan: any
  try {
    const planText = planResponse.response.text()
    const cleaned = planText.replace(/```json|```/g, '').trim()
    plan = JSON.parse(cleaned)
  } catch {
    plan = {
      plan_summary: 'General organization across all services',
      agents_to_invoke: ['gmail_agent', 'drive_agent', 'github_agent'],
      gmail_instruction: 'Check and organize recent emails',
      drive_instruction: 'Organize and summarize files',
      github_instruction: 'Check repository activity',
    }
  }

  // Step 2: Execute sub-agents in parallel
  const agentPromises: Promise<AgentResult>[] = []

  if (plan.agents_to_invoke.includes('gmail_agent')) {
    agentPromises.push(
      gmailAgent({
        auth0UserId: task.auth0UserId,
        instruction: plan.gmail_instruction,
        isEstateMode: task.type === 'estate_executor',
      })
    )
  }

  if (plan.agents_to_invoke.includes('drive_agent')) {
    agentPromises.push(
      driveAgent({
        auth0UserId: task.auth0UserId,
        instruction: plan.drive_instruction,
        isEstateMode: task.type === 'estate_executor',
      })
    )
  }

  if (plan.agents_to_invoke.includes('github_agent')) {
    agentPromises.push(
      githubAgent({
        auth0UserId: task.auth0UserId,
        instruction: plan.github_instruction,
        isEstateMode: task.type === 'estate_executor',
      })
    )
  }

  const results = await Promise.allSettled(agentPromises)

  const agentResults: AgentResult[] = results.map((result) => {
    if (result.status === 'fulfilled') return result.value
    return {
      agent: 'unknown',
      success: false,
      summary: 'Agent failed to execute',
      actions: [],
      error: result.reason?.message || 'Unknown error',
    }
  })

  // Step 3: Ask Gemini to summarize the overall result
  const summaryResponse = await model.generateContent(
    `You are WillBot. Summarize what the agents accomplished in 2-3 friendly sentences. Be specific about what was done.

Agent results: ${JSON.stringify(agentResults, null, 2)}
Task type: ${task.type}
Summarize what was accomplished.`
  )

  const overallSummary =
    summaryResponse.response.text() ||
    'Tasks completed across your connected services.'

  return {
    success: agentResults.some((r) => r.success),
    plan: plan.plan_summary,
    results: agentResults,
    overallSummary,
  }
}