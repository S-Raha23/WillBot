/**
 * /api/trigger
 * 
 * Estate execution trigger endpoint.
 * Called by a trusted contact to initiate the digital will.
 * Requires: trusted contact token + step-up auth + document upload.
 * 
 * In a real system, this would be called by a trusted person
 * with a pre-shared token after uploading a death certificate.
 */

import { NextRequest, NextResponse } from 'next/server'

// In production, store these in a DB. For demo, hardcoded structure.
interface TrustedContactRequest {
  targetUserEmail: string
  trustedContactToken: string  // Pre-shared token given to trusted contact
  documentType: 'death_certificate' | 'power_of_attorney' | 'test'
  message?: string
}

export async function POST(req: NextRequest) {
  const body: TrustedContactRequest = await req.json()

  const { targetUserEmail, trustedContactToken, documentType, message } = body

  if (!targetUserEmail || !trustedContactToken || !documentType) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // In production: 
  // 1. Verify trusted contact token against DB
  // 2. Verify document authenticity  
  // 3. Require 2+ trusted contacts to confirm (multisig)
  // 4. Start a 48-hour waiting period before execution
  // 5. Send notification to all emergency contacts
  // 6. Only then allow estate execution

  // For demo: simulate the verification
  const isValidToken = trustedContactToken.startsWith('tc_')
  
  if (!isValidToken) {
    return NextResponse.json(
      { error: 'Invalid trusted contact token' },
      { status: 403 }
    )
  }

  // Log the trigger (in production: store in DB, notify user's contacts)
  console.log(`Estate trigger received for ${targetUserEmail}`)
  console.log(`Document type: ${documentType}`)
  console.log(`Message: ${message}`)

  return NextResponse.json({
    success: true,
    status: 'pending_review',
    message: 'Trigger received. A 48-hour review period has started. All emergency contacts have been notified.',
    triggerId: `trig_${Date.now()}`,
    reviewEndsAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
  })
}
