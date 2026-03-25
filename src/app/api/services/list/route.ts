/**
 * /api/services/list
 * Returns all services connected via Auth0 Token Vault for current user
 */

import { NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'
import { listConnectedServices } from '@/lib/token-vault'

export async function GET() {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const services = await listConnectedServices(session.user.sub)
  return NextResponse.json({ services })
}
