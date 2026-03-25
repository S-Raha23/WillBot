'use client'

interface ServiceCardProps {
  service: 'google' | 'github'
  connected: boolean
  scopes?: string[]
  connectedAt?: number
  onRevoke?: () => void
}

const META = {
  google: { icon: '🔵', name: 'Google (Gmail + Drive)' },
  github: { icon: '⚫', name: 'GitHub' },
}

export default function ServiceCard({
  service,
  connected,
  scopes = [],
  connectedAt,
  onRevoke,
}: ServiceCardProps) {
  const meta = META[service]

  return (
    <div
      className={`glass rounded-xl p-5 border ${
        connected ? 'border-green-500/20' : 'border-slate/30'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.icon}</span>
          <span className="font-mono text-sm text-ghost">{meta.name}</span>
        </div>
        <span
          className={`font-mono text-xs px-2 py-0.5 rounded-full ${
            connected ? 'bg-green-900/30 text-green-400' : 'bg-slate/50 text-mist'
          }`}
        >
          {connected ? 'Vault ✓' : 'Not connected'}
        </span>
      </div>

      {connected && connectedAt && (
        <p className="font-mono text-xs text-mist/50 mb-3">
          Connected {new Date(connectedAt).toLocaleDateString()}
        </p>
      )}

      {connected ? (
        <button
          onClick={onRevoke}
          className="w-full border border-red-500/20 hover:border-red-500/50 text-red-400/70 hover:text-red-400 font-mono text-xs py-2 rounded transition-all"
        >
          Revoke
        </button>
      ) : (
        <a
          href={`/api/services/connect?service=${service}`}
          className="block text-center border border-slate/40 hover:border-mist/40 text-mist hover:text-ghost font-mono text-xs py-2 rounded transition-all"
        >
          Connect
        </a>
      )}
    </div>
  )
}
