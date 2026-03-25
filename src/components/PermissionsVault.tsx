'use client'

import { useEffect, useState } from 'react'

interface ConnectedService {
  service: 'google' | 'github'
  connectedAt: number
  scopes: string
}

const SERVICE_META = {
  google: {
    name: 'Google (Gmail + Drive)',
    icon: '🔵',
    scopes: ['gmail.readonly', 'gmail.send', 'gmail.labels', 'drive.readonly', 'drive.file'],
    connectLabel: 'Connect Google',
    color: 'text-blue-400',
  },
  github: {
    name: 'GitHub',
    icon: '⚫',
    scopes: ['repo', 'user', 'read:org'],
    connectLabel: 'Connect GitHub',
    color: 'text-purple-400',
  },
}

export default function PermissionsVault() {
  const [services, setServices] = useState<ConnectedService[]>([])
  const [loading, setLoading] = useState(true)
  const [revoking, setRevoking] = useState<string | null>(null)

  const fetchServices = async () => {
    setLoading(true)
    const res = await fetch('/api/services/list')
    const data = await res.json()
    setServices(data.services || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchServices()
  }, [])

  const handleRevoke = async (service: string) => {
    if (!confirm(`Disconnect ${service}? Agents will no longer be able to access this service.`)) return
    setRevoking(service)
    await fetch('/api/services/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service }),
    })
    await fetchServices()
    setRevoking(null)
  }

  const connectedServices = new Set(services.map((s) => s.service))

  return (
    <div className="space-y-6">
      {/* Vault explanation */}
      <div className="glass rounded-xl p-6 border border-ember/20 bg-ember/5">
        <div className="flex items-start gap-4">
          <div className="text-2xl">🔒</div>
          <div>
            <h3 className="font-mono text-sm text-ember mb-1">Auth0 Token Vault</h3>
            <p className="font-body text-xs text-mist leading-relaxed">
              All OAuth tokens are stored exclusively inside Auth0's secure Token Vault.
              WillBot's servers never log or store raw credentials.
              Each agent retrieves tokens at runtime — your consent governs every action.
            </p>
          </div>
        </div>
      </div>

      {/* Services grid */}
      <div>
        <h2 className="font-mono text-xs text-mist uppercase tracking-widest mb-4">
          Connected Services
        </h2>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 spinner"></div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {(Object.keys(SERVICE_META) as Array<keyof typeof SERVICE_META>).map((serviceKey) => {
              const meta = SERVICE_META[serviceKey]
              const isConnected = connectedServices.has(serviceKey)
              const connectedData = services.find((s) => s.service === serviceKey)

              return (
                <div
                  key={serviceKey}
                  className={`glass rounded-xl p-6 border transition-all ${
                    isConnected ? 'border-green-500/30' : 'border-slate/30'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{meta.icon}</span>
                      <span className="font-mono text-sm text-ghost">{meta.name}</span>
                    </div>
                    <span
                      className={`font-mono text-xs px-2 py-0.5 rounded-full ${
                        isConnected
                          ? 'bg-green-900/30 text-green-400'
                          : 'bg-slate/50 text-mist'
                      }`}
                    >
                      {isConnected ? 'Connected' : 'Not connected'}
                    </span>
                  </div>

                  {/* Scopes */}
                  <div className="mb-4">
                    <p className="font-mono text-xs text-mist/60 mb-2">Permissions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {meta.scopes.map((scope) => (
                        <span
                          key={scope}
                          className={`font-mono text-xs px-2 py-0.5 rounded border ${
                            isConnected
                              ? 'border-green-500/20 bg-green-900/10 text-green-400/80'
                              : 'border-slate/30 bg-ash/50 text-mist/50'
                          }`}
                        >
                          {scope}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Connected timestamp */}
                  {connectedData && (
                    <p className="font-mono text-xs text-mist/50 mb-4">
                      Stored in vault:{' '}
                      {new Date(connectedData.connectedAt).toLocaleDateString()}
                    </p>
                  )}

                  {/* Action button */}
                  {isConnected ? (
                    <button
                      onClick={() => handleRevoke(serviceKey)}
                      disabled={revoking === serviceKey}
                      className="w-full border border-red-500/30 hover:border-red-500/60 text-red-400 hover:text-red-300 font-mono text-xs py-2 rounded transition-all disabled:opacity-40"
                    >
                      {revoking === serviceKey ? 'Revoking…' : '✕ Revoke Access'}
                    </button>
                  ) : (
                    <a
                      href={`/api/services/connect?service=${serviceKey}`}
                      className="block w-full text-center bg-ash hover:bg-slate border border-slate/60 hover:border-mist/40 text-ghost font-mono text-xs py-2 rounded transition-all"
                    >
                      + {meta.connectLabel}
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* One-click revoke all */}
      {services.length > 0 && (
        <div className="glass rounded-xl p-4 border border-red-500/10 text-center">
          <p className="font-mono text-xs text-mist/50 mb-3">
            Emergency: Remove all WillBot access immediately
          </p>
          <button
            onClick={async () => {
              if (!confirm('Revoke ALL service access? This cannot be undone.')) return
              await Promise.all(services.map((s) => handleRevoke(s.service)))
            }}
            className="font-mono text-xs text-red-500/60 hover:text-red-400 border border-red-500/20 hover:border-red-500/40 px-4 py-2 rounded transition-all"
          >
            ⚠ Revoke All Tokens
          </button>
        </div>
      )}
    </div>
  )
}
