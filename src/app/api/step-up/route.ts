/**
 * /api/step-up
 * 
 * Handles step-up authentication for high-stakes actions.
 * For the estate executor, we require the user to re-authenticate
 * with a higher assurance level before proceeding.
 * 
 * In production: Use Auth0's step-up authentication API.
 * For demo: We simulate with a re-login + special scope.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { action, confirmationCode } = await req.json()

  if (action === 'initiate') {
    // In production: trigger Auth0 step-up auth flow
    // Return a challenge that the user must complete
    return NextResponse.json({
      challenge: 'email_verification',
      message: `A verification code has been sent to ${session.user.email}`,
      // In production, actually send the email via Auth0 Actions or your email provider
      // For demo, the code is always "WILLBOT-CONFIRM"
    })
  }

  if (action === 'verify') {
    // Verify the step-up confirmation
    // In production: verify against Auth0's step-up auth response
    const DEMO_CODE = 'WILLBOT-CONFIRM'
    
    if (confirmationCode === DEMO_CODE) {
      // Issue a short-lived step-up token
      const stepUpToken = `stepup_verified_${session.user.sub}_${Date.now()}`
      return NextResponse.json({
        verified: true,
        stepUpToken,
        expiresIn: 300, // 5 minutes
      })
    }

    return NextResponse.json(
      { verified: false, error: 'Invalid confirmation code' },
      { status: 400 }
    )
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}
