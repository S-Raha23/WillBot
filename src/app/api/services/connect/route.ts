/**
 * /api/services/connect
 * 
 * Initiates OAuth flow for a third-party service.
 * Redirects user to Google/GitHub OAuth consent screen.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'

export async function GET(req: NextRequest) {
  const session = await getSession()
  
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const service = searchParams.get('service')
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  if (service === 'google') {
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: `${baseUrl}/api/services/callback/google`,
      response_type: 'code',
      scope: [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/gmail.labels',
        'https://www.googleapis.com/auth/drive.readonly',
        'https://www.googleapis.com/auth/drive.file',
      ].join(' '),
      access_type: 'offline',
      prompt: 'consent',
      // Pass Auth0 user ID in state for vault storage
      state: Buffer.from(JSON.stringify({ 
        userId: session.user.sub,
        service: 'google' 
      })).toString('base64'),
    })
    return NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params}`
    )
  }

  if (service === 'github') {
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID!,
      redirect_uri: `${baseUrl}/api/services/callback/github`,
      scope: 'repo user read:org',
      state: Buffer.from(JSON.stringify({ 
        userId: session.user.sub,
        service: 'github' 
      })).toString('base64'),
    })
    return NextResponse.redirect(
      `https://github.com/login/oauth/authorize?${params}`
    )
  }

  return NextResponse.json({ error: 'Unknown service' }, { status: 400 })
}
