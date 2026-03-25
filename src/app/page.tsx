import Link from 'next/link'
import { getSession } from '@auth0/nextjs-auth0'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  const session = await getSession()
  if (session?.user) redirect('/dashboard')

  return (
    <main className="mesh-bg min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6 border-b border-slate/30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-ember/20 border border-ember/40 flex items-center justify-center">
            <span className="text-ember text-xs font-mono">W</span>
          </div>
          <span className="font-display text-xl text-pure tracking-wide">WillBot</span>
        </div>
        <a
          href="/api/auth/login"
          className="font-mono text-sm text-mist hover:text-pure transition-colors border border-slate/50 hover:border-mist/50 px-4 py-2 rounded"
        >
          Sign In →
        </a>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 border border-ember/30 bg-ember/5 rounded-full px-4 py-1.5 mb-10 animate-slide-up">
            <div className="w-1.5 h-1.5 rounded-full bg-ember status-dot"></div>
            <span className="font-mono text-xs text-ember">Powered by Auth0 Token Vault × Claude AI</span>
          </div>

          {/* Headline */}
          <h1 className="font-display text-6xl md:text-8xl text-pure leading-none mb-6 animate-slide-up-delay-1">
            Your digital life,<br />
            <em className="text-ember">managed forever.</em>
          </h1>

          <p className="font-body text-mist text-lg md:text-xl max-w-2xl mx-auto mb-12 animate-slide-up-delay-2 leading-relaxed">
            WillBot is an AI agent that organizes your Gmail, Drive, and GitHub daily —
            and executes your digital will when the time comes.
            Credentials are never exposed; Auth0 Token Vault handles everything.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-3">
            <a
              href="/api/auth/login"
              className="bg-ember hover:bg-ember-dim text-white font-mono text-sm px-8 py-4 rounded transition-all ember-glow hover:scale-105"
            >
              Get Started Free →
            </a>
            <a
              href="#how-it-works"
              className="border border-slate/60 hover:border-mist/60 text-mist hover:text-pure font-mono text-sm px-8 py-4 rounded transition-all"
            >
              How It Works
            </a>
          </div>
        </div>
      </div>

      {/* How it works */}
      <section id="how-it-works" className="px-6 py-24 border-t border-slate/20">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display text-4xl text-center text-pure mb-4">How WillBot works</h2>
          <p className="text-mist text-center font-body mb-16 max-w-xl mx-auto">
            Three AI agents work together, each authorized through Auth0 Token Vault.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '✉',
                service: 'Gmail Agent',
                desc: 'Reads, labels, and organizes your inbox daily. In estate mode: sends farewell messages and archives.',
                color: 'from-red-900/20 to-transparent',
              },
              {
                icon: '📁',
                service: 'Drive Agent',
                desc: 'Monitors file activity and storage. In estate mode: catalogs everything and transfers to your heir.',
                color: 'from-blue-900/20 to-transparent',
              },
              {
                icon: '⌥',
                service: 'GitHub Agent',
                desc: 'Audits repositories and activity. In estate mode: archives repos and creates a lasting legacy README.',
                color: 'from-purple-900/20 to-transparent',
              },
            ].map((item, i) => (
              <div key={i} className={`glass rounded-xl p-6 bg-gradient-to-b ${item.color}`}>
                <div className="text-3xl mb-4">{item.icon}</div>
                <h3 className="font-mono text-sm text-ember mb-2">{item.service}</h3>
                <p className="font-body text-mist text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Security note */}
          <div className="mt-12 glass rounded-xl p-6 text-center">
            <p className="font-mono text-xs text-mist">
              <span className="text-ember">🔒 Auth0 Token Vault</span> holds all OAuth credentials. 
              WillBot never stores or logs raw tokens. Your credentials exist only inside Auth0's secure vault.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate/20 px-8 py-6 text-center">
        <p className="font-mono text-xs text-mist/50">
          Built for the Auth0 for AI Agents Hackathon · WillBot
        </p>
      </footer>
    </main>
  )
}
