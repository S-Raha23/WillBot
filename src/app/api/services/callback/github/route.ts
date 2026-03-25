/**
 * /api/services/callback/github
 * Exchanges GitHub code for token, stores in Auth0 Token Vault.
 */

import { NextRequest, NextResponse } from 'next/server'
import { storeToken } from '@/lib/token-vault'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  if (error || !code || !state) {
    return NextResponse.redirect(`${baseUrl}/dashboard?error=github_oauth_denied`)
  }

  let stateData: { userId: string; service: string }
  try {
    stateData = JSON.parse(Buffer.from(state, 'base64').toString())
  } catch {
    return NextResponse.redirect(`${baseUrl}/dashboard?error=invalid_state`)
  }

  // Exchange code for GitHub access token
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID!,
      client_secret: process.env.GITHUB_CLIENT_SECRET!,
      code,
      redirect_uri: `${baseUrl}/api/services/callback/github`,
    }),
  })

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${baseUrl}/dashboard?error=token_exchange_failed`)
  }

  const tokenData = await tokenRes.json()

  if (tokenData.error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=${tokenData.error}`
    )
  }

  // Store in Auth0 Token Vault
  await storeToken(stateData.userId, 'github', {
    access_token: tokenData.access_token,
    scope: tokenData.scope,
  })

  return NextResponse.redirect(`${baseUrl}/dashboard?connected=github`)
}
