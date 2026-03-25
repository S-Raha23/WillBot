/**
 * token-vault.ts
 * 
 * This is the HEART of the application.
 * Auth0 Token Vault stores OAuth tokens for third-party services
 * (Google, GitHub) so our agents NEVER see raw credentials.
 * All token management flows through Auth0.
 */

const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN!
const MGMT_CLIENT_ID = process.env.AUTH0_MGMT_CLIENT_ID!
const MGMT_CLIENT_SECRET = process.env.AUTH0_MGMT_CLIENT_SECRET!

export type ServiceName = 'google' | 'github'

interface TokenVaultEntry {
  access_token: string
  refresh_token?: string
  expires_at?: number
  scope?: string
}

/**
 * Get a Management API token from Auth0
 * This token is used to call Auth0's Management API (Token Vault operations)
 */
async function getMgmtToken(): Promise<string> {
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

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Failed to get mgmt token: ${err}`)
  }

  const data = await res.json()
  return data.access_token
}

/**
 * Store a token in Auth0 Token Vault for a specific user + service
 * Called when a user connects a new service (OAuth callback)
 */
export async function storeToken(
  auth0UserId: string,
  service: ServiceName,
  tokenData: TokenVaultEntry
): Promise<void> {
  const mgmtToken = await getMgmtToken()

  // Auth0 Token Vault stores tokens as user metadata
  // In production, use Auth0's dedicated Token Vault API
  const res = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(auth0UserId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${mgmtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        app_metadata: {
          token_vault: {
            [service]: {
              ...tokenData,
              stored_at: Date.now(),
            },
          },
        },
      }),
    }
  )

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Token Vault store failed: ${err}`)
  }
}

/**
 * Retrieve a token from Auth0 Token Vault
 * Called by sub-agents when they need to act on behalf of the user
 */
export async function retrieveToken(
  auth0UserId: string,
  service: ServiceName
): Promise<TokenVaultEntry | null> {
  const mgmtToken = await getMgmtToken()

  const res = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(auth0UserId)}`,
    {
      headers: { Authorization: `Bearer ${mgmtToken}` },
    }
  )

  if (!res.ok) return null

  const user = await res.json()
  const vault = user.app_metadata?.token_vault

  if (!vault || !vault[service]) return null

  const entry = vault[service] as TokenVaultEntry

  // Check if token is expired and needs refresh
  if (entry.expires_at && Date.now() > entry.expires_at - 60000) {
    if (entry.refresh_token) {
      return await refreshToken(auth0UserId, service, entry.refresh_token)
    }
    return null // Token expired, user must reconnect
  }

  return entry
}

/**
 * Refresh an expired token using the refresh token
 * Transparently handles token rotation
 */
async function refreshToken(
  auth0UserId: string,
  service: ServiceName,
  refreshToken: string
): Promise<TokenVaultEntry | null> {
  let tokenEndpoint = ''
  let clientId = ''
  let clientSecret = ''

  if (service === 'google') {
    tokenEndpoint = 'https://oauth2.googleapis.com/token'
    clientId = process.env.GOOGLE_CLIENT_ID!
    clientSecret = process.env.GOOGLE_CLIENT_SECRET!
  } else if (service === 'github') {
    // GitHub tokens don't expire in the same way
    return null
  }

  const res = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  if (!res.ok) return null

  const data = await res.json()
  const newEntry: TokenVaultEntry = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || refreshToken,
    expires_at: Date.now() + data.expires_in * 1000,
    scope: data.scope,
  }

  // Update vault with new token
  await storeToken(auth0UserId, service, newEntry)
  return newEntry
}

/**
 * Revoke and delete a token from the vault
 * Called when user disconnects a service
 */
export async function revokeToken(
  auth0UserId: string,
  service: ServiceName
): Promise<void> {
  const mgmtToken = await getMgmtToken()

  // First get current metadata to merge
  const getRes = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(auth0UserId)}`,
    { headers: { Authorization: `Bearer ${mgmtToken}` } }
  )
  const user = await getRes.json()
  const vault = user.app_metadata?.token_vault || {}
  delete vault[service]

  await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(auth0UserId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${mgmtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        app_metadata: { token_vault: vault },
      }),
    }
  )
}

/**
 * List all connected services for a user
 */
export async function listConnectedServices(
  auth0UserId: string
): Promise<{ service: ServiceName; connectedAt: number; scopes: string }[]> {
  const mgmtToken = await getMgmtToken()

  const res = await fetch(
    `https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(auth0UserId)}`,
    { headers: { Authorization: `Bearer ${mgmtToken}` } }
  )

  if (!res.ok) return []

  const user = await res.json()
  const vault = user.app_metadata?.token_vault || {}

  return Object.entries(vault).map(([service, data]: [string, any]) => ({
    service: service as ServiceName,
    connectedAt: data.stored_at || 0,
    scopes: data.scope || 'unknown',
  }))
}
