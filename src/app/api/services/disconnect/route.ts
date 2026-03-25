/**
 * /api/services/disconnect
 * Revokes a service token from Auth0 Token Vault
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'
import { revokeToken, ServiceName } from '@/lib/token-vault'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { service } = await req.json()
  if (!service) {
    return NextResponse.json({ error: 'Missing service' }, { status: 400 })
  }

  await revokeToken(session.user.sub, service as ServiceName)
  return NextResponse.json({ success: true, revoked: service })
}
