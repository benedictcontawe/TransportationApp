import { useState, type FormEvent } from 'react'
import { IconCheck, IconX } from '@tabler/icons-react'

export function EmployeeForm({
  busy,
  onClose,
  onSubmit,
}: {
  busy: boolean
  onClose: () => void
  onSubmit: (input: { name: string; email: string; password: string; role: 'ADMIN' | 'EMPLOYEE' }) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'ADMIN' | 'EMPLOYEE'>('EMPLOYEE')

  async function submit(event: FormEvent) {
    event.preventDefault()
    await onSubmit({ name, email, password, role })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="employee-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <p className="kicker">Account provisioning</p>
            <h2 id="employee-title">Add employee</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close employee form">
            <IconX size={20} />
          </button>
        </header>
        <form className="employee-form" onSubmit={submit}>
          <label>
            Full name
            <input value={name} onChange={(event) => setName(event.target.value)} minLength={2} required />
          </label>
          <label>
            Work email
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="off" required />
          </label>
          <label>
            Temporary password
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
            <small>At least 8 characters. Share it securely with the employee.</small>
          </label>
          <label>
            Role
            <select value={role} onChange={(event) => setRole(event.target.value as 'ADMIN' | 'EMPLOYEE')}>
              <option value="EMPLOYEE">Employee</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <div className="permission-note">
            <IconCheck size={18} />
            <span>
              {role === 'ADMIN'
                ? 'Admin can manage shipments and employee accounts.'
                : 'Employee can view and flag shipments but cannot create, edit, or delete.'}
            </span>
          </div>
          <footer className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? 'Creating...' : 'Create account'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
