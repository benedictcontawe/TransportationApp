import { useState, type FormEvent } from 'react'
import { IconArrowRight, IconRoute, IconShieldLock } from '@tabler/icons-react'
import { graphqlRequest } from '../graphql'
import type { User } from '../types'

type Props = {
  onLogin: (token: string, user: User) => void
}

export function Login({ onLogin }: Props) {
  const [email, setEmail] = useState('admin@northstar.test')
  const [password, setPassword] = useState('Admin123!')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = await graphqlRequest<{ login: { token: string; user: User } }>(
        `mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            token
            user { id name email role }
          }
        }`,
        { email, password },
      )
      onLogin(data.login.token, data.login.user)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in')
    } finally {
      setBusy(false)
    }
  }

  function useDemo(role: 'admin' | 'employee') {
    if (role === 'admin') {
      setEmail('admin@northstar.test')
      setPassword('Admin123!')
    } else {
      setEmail('employee@northstar.test')
      setPassword('Employee123!')
    }
  }

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Northstar operations overview">
        <div className="login-brand">
          <span className="brand-mark"><IconRoute size={24} stroke={1.8} /></span>
          <span>Northstar TMS</span>
        </div>
        <div className="story-copy">
          <p className="kicker">Shipment intelligence</p>
          <h1>Every handoff.<br />One clear route.</h1>
          <p>Plan, monitor, and resolve freight movement from a single operational command center.</p>
        </div>
        <div className="story-stat">
          <IconShieldLock size={22} stroke={1.8} />
          <span>Role-secured GraphQL operations</span>
        </div>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <div>
            <p className="kicker">Operations access</p>
            <h2>Welcome back</h2>
            <p className="muted">Use either demonstration account to review role permissions.</p>
          </div>

          <label>
            Email address
            <input
              autoComplete="username"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {error ? <div className="form-error" role="alert">{error}</div> : null}

          <button className="primary-button login-button" type="submit" disabled={busy}>
            <span>{busy ? 'Signing in...' : 'Sign in to command center'}</span>
            <IconArrowRight size={18} stroke={1.8} />
          </button>

          <div className="demo-accounts">
            <span>Demo access</span>
            <button type="button" onClick={() => useDemo('admin')}>Admin</button>
            <button type="button" onClick={() => useDemo('employee')}>Employee</button>
          </div>
        </form>
      </section>
    </main>
  )
}
