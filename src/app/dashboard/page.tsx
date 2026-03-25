'use client'

import { useUser } from '@auth0/nextjs-auth0/client'
import { useState } from 'react'
import AgentRunner from '@/components/AgentRunner'
import PermissionsVault from '@/components/PermissionsVault'
import EstateExecutor from '@/components/EstateExecutor'
import ActivityLog from '@/components/ActivityLog'

export default function DashboardPage() {
  const { user, isLoading } = useUser()
  const [activeTab, setActiveTab] = useState<'agents' | 'services' | 'history' | 'estate'>('agents')

  if (isLoading) {
    return (
      <div className="mesh-bg min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 spinner"></div>
      </div>
    )
  }

  if (!user) {
    if (typeof window !== 'undefined') window.location.href = '/api/auth/login'
    return null
  }

  const tabs = [
    { id: 'agents', label: 'Run Agents' },
    { id: 'services', label: 'Vault & Permissions' },
    { id: 'history', label: 'Activity Log' },
    { id: 'estate', label: '⚠ Estate Executor' },
  ] as const

  return (
    <div className="mesh-bg min-h-screen">
      {/* Top Nav */}
      <nav className="border-b border-slate/30 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-ember/20 border border-ember/40 flex items-center justify-center">
            <span className="text-ember text-xs font-mono">W</span>
          </div>
          <span className="font-display text-lg text-pure">WillBot</span>
        </div>

        <div className="flex items-center gap-4">
          <a
            href="/will"
            className="font-mono text-xs text-mist/70 hover:text-ghost border border-slate/30 hover:border-slate/60 px-3 py-1.5 rounded transition-all"
          >
            📜 My Will
          </a>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 status-dot"></div>
            <span className="font-mono text-xs text-mist">
              {user.name || user.email}
            </span>
          </div>
          <a
            href="/api/auth/logout"
            className="font-mono text-xs text-mist/60 hover:text-mist border border-slate/30 hover:border-slate/60 px-3 py-1.5 rounded transition-all"
          >
            Sign Out
          </a>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 animate-slide-up">
          <h1 className="font-display text-4xl text-pure mb-2">
            Your Digital Life Dashboard
          </h1>
          <p className="font-body text-mist text-sm">
            All agents authorized via{' '}
            <span className="text-ember font-mono">Auth0 Token Vault</span>.
            No raw credentials stored here.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-slate/30 animate-slide-up-delay-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`font-mono text-xs px-4 py-3 border-b-2 transition-all -mb-px ${
                activeTab === tab.id
                  ? 'border-ember text-ember'
                  : 'border-transparent text-mist hover:text-ghost'
              } ${tab.id === 'estate' ? 'ml-auto' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="animate-slide-up-delay-2">
          {activeTab === 'agents' && <AgentRunner />}
          {activeTab === 'services' && <PermissionsVault />}
          {activeTab === 'history' && <ActivityLog />}
          {activeTab === 'estate' && <EstateExecutor />}
        </div>
      </div>
    </div>
  )
}
