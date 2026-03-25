'use client'

import { useState, useEffect } from 'react'

interface WillConfig {
  heirEmail: string
  heirName: string
  trustedContacts: { name: string; email: string; token: string }[]
  farewellMessage: string
  githubHeirUsername: string
  deleteAfterTransfer: boolean
  notifyPlatforms: string[]
}

const DEFAULT_CONFIG: WillConfig = {
  heirEmail: '',
  heirName: '',
  trustedContacts: [],
  farewellMessage: '',
  githubHeirUsername: '',
  deleteAfterTransfer: false,
  notifyPlatforms: ['gmail', 'drive', 'github'],
}

export default function WillConfigPage() {
  const [config, setConfig] = useState<WillConfig>(DEFAULT_CONFIG)
  const [saved, setSaved] = useState(false)
  const [newContact, setNewContact] = useState({ name: '', email: '' })

  useEffect(() => {
    const stored = localStorage.getItem('willbot_will_config')
    if (stored) {
      try { setConfig(JSON.parse(stored)) } catch {}
    }
  }, [])

  const save = () => {
    localStorage.setItem('willbot_will_config', JSON.stringify(config))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const addContact = () => {
    if (!newContact.name || !newContact.email) return
    const token = `tc_${Math.random().toString(36).slice(2, 10)}`
    setConfig((c) => ({
      ...c,
      trustedContacts: [...c.trustedContacts, { ...newContact, token }],
    }))
    setNewContact({ name: '', email: '' })
  }

  const removeContact = (i: number) => {
    setConfig((c) => ({
      ...c,
      trustedContacts: c.trustedContacts.filter((_, idx) => idx !== i),
    }))
  }

  return (
    <div className="mesh-bg min-h-screen">
      <nav className="border-b border-slate/30 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/dashboard" className="font-mono text-xs text-mist hover:text-ghost">← Dashboard</a>
        </div>
        <span className="font-display text-lg text-pure">Configure Your Digital Will</span>
        <div />
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">

        {/* Heir */}
        <section className="glass rounded-xl p-6 border border-slate/30">
          <h2 className="font-mono text-xs text-ember uppercase tracking-widest mb-4">Digital Heir</h2>
          <p className="font-body text-xs text-mist mb-4">
            This person will receive ownership of your Drive files and GitHub repositories.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="font-mono text-xs text-mist block mb-1">Heir Full Name</label>
              <input
                type="text"
                value={config.heirName}
                onChange={(e) => setConfig((c) => ({ ...c, heirName: e.target.value }))}
                placeholder="Jane Doe"
                className="w-full bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-3 py-2 font-body text-sm text-ghost focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono text-xs text-mist block mb-1">Heir Email</label>
              <input
                type="email"
                value={config.heirEmail}
                onChange={(e) => setConfig((c) => ({ ...c, heirEmail: e.target.value }))}
                placeholder="heir@example.com"
                className="w-full bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-3 py-2 font-body text-sm text-ghost focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-mono text-xs text-mist block mb-1">GitHub Username (for repo transfer)</label>
              <input
                type="text"
                value={config.githubHeirUsername}
                onChange={(e) => setConfig((c) => ({ ...c, githubHeirUsername: e.target.value }))}
                placeholder="github-username"
                className="w-full bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-3 py-2 font-body text-sm text-ghost focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Farewell message */}
        <section className="glass rounded-xl p-6 border border-slate/30">
          <h2 className="font-mono text-xs text-ember uppercase tracking-widest mb-4">Farewell Message</h2>
          <p className="font-body text-xs text-mist mb-4">
            This message will be sent from your Gmail to your contacts list when the will is executed.
          </p>
          <textarea
            value={config.farewellMessage}
            onChange={(e) => setConfig((c) => ({ ...c, farewellMessage: e.target.value }))}
            placeholder="Dear friends and family, by the time you read this..."
            className="w-full bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-4 py-3 font-body text-sm text-ghost placeholder-mist/30 resize-none focus:outline-none"
            rows={5}
          />
        </section>

        {/* Trusted contacts */}
        <section className="glass rounded-xl p-6 border border-slate/30">
          <h2 className="font-mono text-xs text-ember uppercase tracking-widest mb-2">Trusted Contacts</h2>
          <p className="font-body text-xs text-mist mb-4">
            These people can trigger your digital will. Each receives a unique token to use at{' '}
            <span className="font-mono text-ghost">/api/trigger</span>. Share tokens privately.
          </p>

          {/* Existing contacts */}
          {config.trustedContacts.length > 0 && (
            <div className="space-y-2 mb-4">
              {config.trustedContacts.map((contact, i) => (
                <div key={i} className="flex items-center justify-between bg-ash/50 rounded-lg px-4 py-3 border border-slate/30">
                  <div>
                    <div className="font-body text-sm text-ghost">{contact.name}</div>
                    <div className="font-mono text-xs text-mist">{contact.email}</div>
                    <div className="font-mono text-xs text-ember mt-0.5">Token: {contact.token}</div>
                  </div>
                  <button
                    onClick={() => removeContact(i)}
                    className="text-mist/40 hover:text-red-400 font-mono text-xs transition-colors"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add new contact */}
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newContact.name}
              onChange={(e) => setNewContact((c) => ({ ...c, name: e.target.value }))}
              placeholder="Contact name"
              className="bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-3 py-2 font-body text-sm text-ghost focus:outline-none"
            />
            <input
              type="email"
              value={newContact.email}
              onChange={(e) => setNewContact((c) => ({ ...c, email: e.target.value }))}
              placeholder="Contact email"
              className="bg-ash/50 border border-slate/40 focus:border-ember/50 rounded-lg px-3 py-2 font-body text-sm text-ghost focus:outline-none"
            />
          </div>
          <button
            onClick={addContact}
            disabled={!newContact.name || !newContact.email}
            className="mt-3 border border-ember/30 hover:border-ember/60 text-ember font-mono text-xs px-4 py-2 rounded transition-all disabled:opacity-30"
          >
            + Add Trusted Contact
          </button>
        </section>

        {/* Options */}
        <section className="glass rounded-xl p-6 border border-slate/30">
          <h2 className="font-mono text-xs text-ember uppercase tracking-widest mb-4">Execution Options</h2>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setConfig((c) => ({ ...c, deleteAfterTransfer: !c.deleteAfterTransfer }))}
              className={`w-10 h-5 rounded-full transition-all relative ${
                config.deleteAfterTransfer ? 'bg-ember' : 'bg-slate'
              }`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                config.deleteAfterTransfer ? 'left-5' : 'left-0.5'
              }`} />
            </div>
            <span className="font-body text-sm text-ghost">
              Delete original files after transfer to heir
            </span>
          </label>
          <p className="font-body text-xs text-mist mt-2 ml-13">
            If off, files are shared (not moved). Recommended: leave off unless privacy is critical.
          </p>
        </section>

        {/* Save */}
        <button
          onClick={save}
          className="w-full bg-ember hover:bg-ember-dim text-white font-mono text-sm py-4 rounded-xl transition-all"
        >
          {saved ? '✓ Saved' : 'Save Digital Will Configuration'}
        </button>

        <p className="font-mono text-xs text-mist/40 text-center">
          Configuration is stored locally. In production, this would be encrypted and stored in Auth0 app_metadata.
        </p>
      </div>
    </div>
  )
}
