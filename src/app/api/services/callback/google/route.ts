/**
 * /api/services/callback/google
 * 
 * Google OAuth callback.
 * Exchanges code for tokens, stores in Auth0 Token Vault.
 * User never sees raw tokens — only Auth0 does.
 */

import { NextRequest, NextResponse } from 'next/server'
import { storeToken } from '@/lib/token-vault'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=google_oauth_denied`
    )
  }

  if (!code || !state) {
    return NextResponse.redirect(`${baseUrl}/dashboard?error=invalid_callback`)
  }

  // Decode state to get Auth0 user ID
  let stateData: { userId: string; service: string }
  try {
    stateData = JSON.parse(Buffer.from(state, 'base64').toString())
  } catch {
    return NextResponse.redirect(`${baseUrl}/dashboard?error=invalid_state`)
  }

  // Exchange code for tokens with Google
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${baseUrl}/api/services/callback/google`,
      code,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenRes.ok) {
    const err = await tokenRes.text()
    console.error('Google token exchange failed:', err)
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=token_exchange_failed`
    )
  }

  const tokenData = await tokenRes.json()

  // Store securely in Auth0 Token Vault
  // The raw token goes straight to Auth0 — our app never logs it
  await storeToken(stateData.userId, 'google', {
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    expires_at: Date.now() + tokenData.expires_in * 1000,
    scope: tokenData.scope,
  })

  return NextResponse.redirect(`${baseUrl}/dashboard?connected=google`)
}
