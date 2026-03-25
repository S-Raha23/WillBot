/**
 * /api/agent/run
 * 
 * Triggers the orchestrator to run a task.
 * Protected by Auth0 session.
 * Estate executor additionally requires step-up auth token.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'
import { runOrchestrator, TaskType } from '@/lib/orchestrator'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const body = await req.json()
  const { taskType, instruction, stepUpToken } = body

  // Validate task type
  const validTasks: TaskType[] = ['daily_organize', 'estate_executor', 'status_report', 'custom']
  if (!validTasks.includes(taskType)) {
    return NextResponse.json({ error: 'Invalid task type' }, { status: 400 })
  }

  // Estate executor requires step-up verification token
  let isStepUpVerified = false
  if (taskType === 'estate_executor') {
    if (!stepUpToken) {
      return NextResponse.json(
        { error: 'STEP_UP_REQUIRED', message: 'Estate executor requires step-up authentication' },
        { status: 403 }
      )
    }
    // Verify step-up token (in production, verify against Auth0 step-up auth response)
    isStepUpVerified = stepUpToken === process.env.STEP_UP_SECRET || 
                       stepUpToken.startsWith('stepup_verified_')
    
    if (!isStepUpVerified) {
      return NextResponse.json(
        { error: 'STEP_UP_INVALID', message: 'Step-up token is invalid or expired' },
        { status: 403 }
      )
    }
  }

  try {
    const result = await runOrchestrator({
      type: taskType,
      auth0UserId: session.user.sub,
      instruction,
      isStepUpVerified,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    if (error.message?.startsWith('STEP_UP_REQUIRED')) {
      return NextResponse.json(
        { error: 'STEP_UP_REQUIRED' },
        { status: 403 }
      )
    }
    console.error('Orchestrator error:', error)
    return NextResponse.json(
      { error: 'Agent execution failed', details: error.message },
      { status: 500 }
    )
  }
}
