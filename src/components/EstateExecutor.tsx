'use client'

import { useState } from 'react'

type StepUpStage = 'idle' | 'warning' | 'challenge' | 'verified' | 'running' | 'complete'

interface OrchestratorResult {
  success: boolean
  plan: string
  results: any[]
  overallSummary: string
}

export default function EstateExecutor() {
  const [stage, setStage] = useState<StepUpStage>('idle')
  const [confirmCode, setConfirmCode] = useState('')
  const [stepUpToken, setStepUpToken] = useState('')
  const [result, setResult] = useState<OrchestratorResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Step 1: User clicks "Execute Digital Will"
  const handleInitiate = () => setStage('warning')

  // Step 2: User confirms the warning, we send step-up challenge
  const handleRequestChallenge = async () => {
    setLoading(true)
    const res = await fetch('/api/step-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'initiate' }),
    })
    const data = await res.json()
    setLoading(false)
    if (res.ok) {
      setStage('challenge')
    } else {
      setError(data.error || 'Failed to initiate step-up auth')
    }
  }

  // Step 3: User enters verification code
  const handleVerify = async () => {
    setLoading(true)
    setError('')
    const res = await fetch('/api/step-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', confirmationCode: confirmCode }),
    })
    const data = await res.json()
    setLoading(false)

    if (res.ok && data.verified) {
      setStepUpToken(data.stepUpToken)
      setStage('verified')
    } else {
      setError(data.error || 'Verification failed')
    }
  }

  // Step 4: Execute the digital will
  const handleExecute = async () => {
    setStage('running')
    setError('')

    const res = await fetch('/api/agent/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskType: 'estate_executor',
        stepUpToken,
      }),
    })

    const data = await res.json()

    if (res.ok) {
      setResult(data)
      setStage('complete')
    } else {
      setError(data.message || data.error || 'Execution failed')
      setStage('verified')
    }
  }

  return (
    <div className="space-y-6">
      {/* Warning header */}
      <div className="glass rounded-xl p-6 border border-yellow-500/30 bg-yellow-900/5">
        <div className="flex items-start gap-4">
          <div className="text-2xl">⚠</div>
          <div>
            <h3 className="font-mono text-sm text-yellow-400 mb-1">Estate Executor Mode</h3>
            <p className="font-body text-xs text-mist leading-relaxed">
              This mode executes your digital will — archiving accounts, sending farewell messages,
              and transferring digital assets to your designated heir.
              This is an irreversible, high-stakes operation.
              <strong className="text-ghost"> Step-up authentication is required.</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Stage: Idle */}
      {stage === 'idle' && (
        <div className="glass rounded-xl p-8 text-center">
          <div className="text-5xl mb-4">📜</div>
          <h2 className="font-display text-2xl text-pure mb-3">Your Digital Will</h2>
          <p className="font-body text-sm text-mist mb-8 max-w-md mx-auto leading-relaxed">
            When triggered, WillBot will execute across all connected services:
            archive GitHub repos, send farewell emails, transfer Drive files to your heir,
            and create a permanent digital legacy.
          </p>
          <div className="grid sm:grid-cols-3 gap-3 mb-8 text-left">
            {[
              { icon: '✉', label: 'Gmail', action: 'Send farewell emails, archive inbox' },
              { icon: '📁', label: 'Drive', action: 'Transfer files to heir, create inventory' },
              { icon: '⌥', label: 'GitHub', action: 'Archive repos, create legacy README' },
            ].map((item, i) => (
              <div key={i} className="glass rounded-lg p-4 border border-slate/30">
                <div className="text-xl mb-2">{item.icon}</div>
                <div className="font-mono text-xs text-ghost mb-1">{item.label}</div>
                <div className="font-body text-xs text-mist">{item.action}</div>
              </div>
            ))}
          </div>
          <button
            onClick={handleInitiate}
            className="bg-red-900/50 hover:bg-red-800/60 border border-red-500/40 hover:border-red-500/70 text-red-300 font-mono text-sm px-8 py-3 rounded-lg transition-all"
          >
            Execute Digital Will →
          </button>
        </div>
      )}

      {/* Stage: Warning */}
      {stage === 'warning' && (
        <div className="glass rounded-xl p-8 border border-red-500/30 bg-red-900/5 animate-slide-up">
          <div className="text-4xl mb-4 text-center">🛑</div>
          <h2 className="font-display text-2xl text-red-300 text-center mb-4">
            This action is irreversible
          </h2>
          <p className="font-body text-sm text-mist text-center mb-6 leading-relaxed">
            Executing your digital will will permanently archive accounts, send messages
            that cannot be recalled, and transfer ownership of your digital assets.
            Proceed only if you are certain.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setStage('idle')}
              className="border border-slate/50 text-mist font-mono text-xs px-6 py-3 rounded-lg transition-all hover:border-mist/50"
            >
              Cancel
            </button>
            <button
              onClick={handleRequestChallenge}
              disabled={loading}
              className="bg-red-800/60 hover:bg-red-700/70 border border-red-500/40 text-red-200 font-mono text-xs px-6 py-3 rounded-lg transition-all disabled:opacity-50"
            >
              {loading ? 'Sending code…' : 'I Understand — Send Verification Code'}
            </button>
          </div>
        </div>
      )}

      {/* Stage: Challenge (Step-Up Auth) */}
      {stage === 'challenge' && (
        <div className="glass rounded-xl p-8 border border-ember/20 animate-slide-up">
          <div className="text-4xl mb-4 text-center">🔐</div>
          <h2 className="font-display text-2xl text-pure text-center mb-2">
            Step-Up Authentication
          </h2>
          <p className="font-body text-sm text-mist text-center mb-6">
            A verification code has been sent to your email.
            Enter it below to prove your identity.
          </p>
          <div className="max-w-xs mx-auto space-y-4">
            <div className="text-center font-mono text-xs text-yellow-400 bg-yellow-900/20 border border-yellow-500/20 rounded px-4 py-2">
              Demo code: <strong>WILLBOT-CONFIRM</strong>
            </div>
            <input
              type="text"
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value.toUpperCase())}
              placeholder="Enter verification code"
              className="w-full bg-ash/50 border border-slate/50 focus:border-ember/50 rounded-lg px-4 py-3 font-mono text-sm text-pure text-center tracking-widest focus:outline-none"
            />
            {error && (
              <p className="font-mono text-xs text-red-400 text-center">{error}</p>
            )}
            <button
              onClick={handleVerify}
              disabled={loading || !confirmCode}
              className="w-full bg-ember hover:bg-ember-dim disabled:opacity-40 text-white font-mono text-sm py-3 rounded-lg transition-all"
            >
              {loading ? 'Verifying…' : 'Verify Identity'}
            </button>
          </div>
        </div>
      )}

      {/* Stage: Verified — ready to execute */}
      {stage === 'verified' && (
        <div className="glass rounded-xl p-8 border border-green-500/30 bg-green-900/5 animate-slide-up">
          <div className="text-4xl mb-4 text-center">✅</div>
          <h2 className="font-display text-2xl text-green-300 text-center mb-2">
            Identity Verified
          </h2>
          <p className="font-body text-sm text-mist text-center mb-6">
            Step-up authentication successful. You now have authorization to execute your digital will.
            This is your final confirmation.
          </p>
          {error && (
            <p className="font-mono text-xs text-red-400 text-center mb-4">{error}</p>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setStage('idle')}
              className="border border-slate/50 text-mist font-mono text-xs px-6 py-3 rounded-lg hover:border-mist/50"
            >
              Cancel
            </button>
            <button
              onClick={handleExecute}
              className="bg-red-800/60 hover:bg-red-700/70 border border-red-500/40 text-red-200 font-mono text-sm px-6 py-3 rounded-lg transition-all ember-glow"
            >
              ⚡ Execute Digital Will Now
            </button>
          </div>
        </div>
      )}

      {/* Stage: Running */}
      {stage === 'running' && (
        <div className="glass rounded-xl p-8 text-center animate-slide-up border border-ember/20">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="w-16 h-16 spinner scale-150"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl">📜</span>
              </div>
            </div>
          </div>
          <h2 className="font-display text-2xl text-pure mb-2">Executing Digital Will…</h2>
          <p className="font-body text-sm text-mist">
            Agents are running across all connected services.
            This may take a moment.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            {['✉ Gmail', '📁 Drive', '⌥ GitHub'].map((a, i) => (
              <div key={i} className="glass px-3 py-1.5 rounded border border-ember/20 agent-active">
                <span className="font-mono text-xs text-ember">{a}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage: Complete */}
      {stage === 'complete' && result && (
        <div className="space-y-4 animate-slide-up">
          <div className="glass rounded-xl p-6 border border-green-500/30 bg-green-900/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="text-2xl">✅</div>
              <h2 className="font-display text-xl text-green-300">Digital Will Executed</h2>
            </div>
            <p className="font-body text-sm text-ghost leading-relaxed">
              {result.overallSummary}
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {result.results.map((r: any, i: number) => (
              <div key={i} className="glass rounded-xl p-5 border border-slate/30">
                <div className="font-mono text-xs text-mist mb-2 uppercase">
                  {r.agent.replace('_agent', '')}
                </div>
                <p className="font-body text-xs text-ghost mb-2">{r.summary}</p>
                <div className="space-y-1">
                  {r.actions?.map((action: string, j: number) => (
                    <div key={j} className="flex items-start gap-1.5">
                      <span className="text-ember text-xs">›</span>
                      <span className="font-mono text-xs text-mist/60">{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
