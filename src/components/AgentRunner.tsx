'use client'

import { useState } from 'react'

type TaskType = 'daily_organize' | 'status_report' | 'custom'

interface AgentResult {
  agent: string
  success: boolean
  summary: string
  actions: string[]
  error?: string
}

interface OrchestratorResult {
  success: boolean
  plan: string
  results: AgentResult[]
  overallSummary: string
}

const AGENT_ICONS: Record<string, string> = {
  gmail_agent: '✉',
  drive_agent: '📁',
  github_agent: '⌥',
  unknown: '?',
}

const TASK_OPTIONS = [
  {
    type: 'daily_organize' as TaskType,
    label: 'Daily Organize',
    desc: 'Scan and organize Gmail, Drive, and GitHub',
  },
  {
    type: 'status_report' as TaskType,
    label: 'Status Report',
    desc: 'Generate a summary of all connected services',
  },
  {
    type: 'custom' as TaskType,
    label: 'Custom Task',
    desc: 'Give agents a specific instruction',
  },
]

export default function AgentRunner() {
  const [taskType, setTaskType] = useState<TaskType>('daily_organize')
  const [instruction, setInstruction] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<OrchestratorResult | null>(null)
  const [error, setError] = useState('')

  const runAgents = async () => {
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskType, instruction }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.message || data.error || 'Agent run failed')
        return
      }

      setResult(data)
    } catch (e: any) {
      setError(e.message || 'Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Task selector */}
      <div className="glass rounded-xl p-6">
        <h2 className="font-mono text-xs text-mist mb-4 uppercase tracking-widest">
          Select Task
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          {TASK_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              onClick={() => setTaskType(opt.type)}
              className={`text-left p-4 rounded-lg border transition-all ${
                taskType === opt.type
                  ? 'border-ember bg-ember/10 text-pure'
                  : 'border-slate/40 text-mist hover:border-slate/70'
              }`}
            >
              <div className="font-mono text-xs mb-1 font-bold">{opt.label}</div>
              <div className="font-body text-xs opacity-70">{opt.desc}</div>
            </button>
          ))}
        </div>

        {taskType === 'custom' && (
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="e.g. Find all emails from recruiters and label them. Archive GitHub repos older than 2 years."
            className="mt-4 w-full bg-ash/50 border border-slate/40 rounded-lg px-4 py-3 font-body text-sm text-ghost placeholder-mist/40 resize-none focus:outline-none focus:border-ember/50"
            rows={3}
          />
        )}

        <button
          onClick={runAgents}
          disabled={loading}
          className="mt-4 w-full bg-ember hover:bg-ember-dim disabled:opacity-40 disabled:cursor-not-allowed text-white font-mono text-sm py-3 rounded-lg transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 spinner"></div>
              Agents running…
            </>
          ) : (
            '▶ Run Agents'
          )}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="glass border border-red-500/30 bg-red-900/10 rounded-xl p-4">
          <p className="font-mono text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-slide-up">
          {/* Overall summary */}
          <div className="glass rounded-xl p-6 border border-ember/20 bg-ember/5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              <span className="font-mono text-xs text-mist uppercase tracking-widest">
                Mission Complete
              </span>
            </div>
            <p className="font-body text-ghost leading-relaxed">{result.overallSummary}</p>
            <p className="font-mono text-xs text-mist mt-3">
              Plan: <span className="text-ghost">{result.plan}</span>
            </p>
          </div>

          {/* Per-agent results */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.results.map((agentResult, i) => (
              <div
                key={i}
                className={`glass rounded-xl p-5 border ${
                  agentResult.success
                    ? 'border-green-500/20'
                    : 'border-red-500/20'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      {AGENT_ICONS[agentResult.agent] || '?'}
                    </span>
                    <span className="font-mono text-xs text-mist">
                      {agentResult.agent.replace('_agent', '')}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-full ${
                      agentResult.success
                        ? 'bg-green-900/30 text-green-400'
                        : 'bg-red-900/30 text-red-400'
                    }`}
                  >
                    {agentResult.success ? 'OK' : 'FAIL'}
                  </span>
                </div>

                <p className="font-body text-xs text-ghost mb-3 leading-relaxed">
                  {agentResult.summary}
                </p>

                {agentResult.actions.length > 0 && (
                  <div className="space-y-1">
                    {agentResult.actions.map((action, j) => (
                      <div key={j} className="flex items-start gap-2">
                        <span className="text-ember text-xs mt-0.5">›</span>
                        <span className="font-mono text-xs text-mist/70">{action}</span>
                      </div>
                    ))}
                  </div>
                )}

                {agentResult.error && (
                  <p className="font-mono text-xs text-red-400 mt-2">
                    {agentResult.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
