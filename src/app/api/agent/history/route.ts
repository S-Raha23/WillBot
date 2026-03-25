/**
 * /api/agent/history
 * 
 * Stores and retrieves agent run history per user.
 * History is kept in Auth0 user app_metadata so it follows the user
 * across sessions — no separate DB needed.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@auth0/nextjs-auth0'

const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN!
const MGMT_CLIENT_ID = process.env.AUTH0_MGMT_CLIENT_ID!
const MGMT_CLIENT_SECRET = process.env.AUTH0_MGMT_CLIENT_SECRET!

async function getMgmtToken() {
  const res = await fetch(`https://${AUTH0_DOMAIN}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: MGMT_CLIENT_ID,
      client_secret: MGMT_CLIENT_SECRET,
      audience: `https://${AUTH0_DOMAIN}/api/v2/`,
      grant_type: 'client_credentials',
    }),
  })
  const data = await res.json()
  return data.access_token
}

export interface HistoryEntry {
  id: string
  taskType: string
  timestamp: number
  success: boolean
  summary: string
  agentsRun: string[]
}

// GET — retrieve history
export async function GET() {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const mgmtToken = await getMgmtToken()
  const res = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(session.user.sub)}`,
    { headers: { Authorization: `Bearer ${mgmtToken}` } }
  )
  const user = await res.json()
  const history: HistoryEntry[] = user.app_metadata?.agent_history || []

  // Return last 20 entries, newest first
  return NextResponse.json({ history: history.slice(-20).reverse() })
}

// POST — append a new history entry
export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const entry: Omit<HistoryEntry, 'id' | 'timestamp'> = await req.json()
  const newEntry: HistoryEntry = {
    ...entry,
    id: `run_${Date.now()}`,
    timestamp: Date.now(),
  }

  const mgmtToken = await getMgmtToken()

  // Fetch current history
  const getRes = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(session.user.sub)}`,
    { headers: { Authorization: `Bearer ${mgmtToken}` } }
  )
  const user = await getRes.json()
  const history: HistoryEntry[] = user.app_metadata?.agent_history || []

  // Keep last 50 entries
  const updatedHistory = [...history, newEntry].slice(-50)

  await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(session.user.sub)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${mgmtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        app_metadata: { agent_history: updatedHistory },
      }),
    }
  )

  return NextResponse.json({ success: true, entry: newEntry })
}
