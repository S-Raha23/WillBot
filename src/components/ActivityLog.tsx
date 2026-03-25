'use client'

import { useEffect, useState } from 'react'

interface HistoryEntry {
  id: string
  taskType: string
  timestamp: number
  success: boolean
  summary: string
  agentsRun: string[]
}

const TASK_LABELS: Record<string, string> = {
  daily_organize: 'Daily Organize',
  status_report: 'Status Report',
  estate_executor: '⚠ Estate Executor',
  custom: 'Custom Task',
}

const AGENT_ICONS: Record<string, string> = {
  gmail_agent: '✉',
  drive_agent: '📁',
  github_agent: '⌥',
}

export default function ActivityLog() {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/agent/history')
      .then((r) => r.json())
      .then((d) => {
        setHistory(d.history || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="w-5 h-5 spinner"></div>
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="glass rounded-xl p-8 text-center border border-slate/20">
        <p className="font-mono text-xs text-mist">No agent runs yet. Run your first task above.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <h2 className="font-mono text-xs text-mist uppercase tracking-widest mb-4">
        Agent Run History
      </h2>
      {history.map((entry) => (
        <div
          key={entry.id}
          className={`glass rounded-lg px-5 py-4 border flex items-start gap-4 ${
            entry.taskType === 'estate_executor'
              ? 'border-red-500/20 bg-red-900/5'
              : 'border-slate/20'
          }`}
        >
          {/* Status */}
          <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
            entry.success ? 'bg-green-400' : 'bg-red-400'
          }`} />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs text-ghost">
                {TASK_LABELS[entry.taskType] || entry.taskType}
              </span>
              <div className="flex gap-1">
                {entry.agentsRun?.map((agent) => (
                  <span key={agent} className="text-xs" title={agent}>
                    {AGENT_ICONS[agent] || '?'}
                  </span>
                ))}
              </div>
            </div>
            <p className="font-body text-xs text-mist mt-1 line-clamp-2">
              {entry.summary}
            </p>
          </div>

          {/* Timestamp */}
          <div className="font-mono text-xs text-mist/40 flex-shrink-0">
            {new Date(entry.timestamp).toLocaleDateString()}{' '}
            {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      ))}
    </div>
  )
}
