import { IconUserPlus, IconUsers } from '@tabler/icons-react'
import type { User } from '../types'
import { PageHeading } from '../components/PageHeading'

export function TeamPage({
  users,
  currentUserId,
  busy,
  onAdd,
  onRoleChange,
}: {
  users: User[]
  currentUserId: string
  busy: boolean
  onAdd: () => void
  onRoleChange: (member: User, role: 'ADMIN' | 'EMPLOYEE') => void
}) {
  return (
    <>
      <PageHeading
        kicker="Access administration"
        title="Team access"
        copy="Create employee accounts and explain role permissions during the examination."
        action={
          <button className="primary-button" type="button" onClick={onAdd}>
            <IconUserPlus size={18} /> Add employee
          </button>
        }
      />
      <section className="workspace-card page-card">
        <header>
          <div>
            <h2>Authorized users</h2>
            <p>{users.length} accounts can access the TMS</p>
          </div>
          <IconUsers size={21} />
        </header>
        <div className="team-table">
          <div className="team-row team-head">
            <span>User</span>
            <span>Email</span>
            <span>Role</span>
            <span>API permissions</span>
          </div>
          {users.map((member) => (
            <div className="team-row" key={member.id}>
              <span>
                <span className="avatar">
                  {member.name
                    .split(' ')
                    .map((part) => part[0])
                    .join('')}
                </span>
                <b>{member.name}</b>
              </span>
              <span>{member.email}</span>
              <span>
                <select
                  className={`role-select ${member.role.toLowerCase()}`}
                  value={member.role}
                  disabled={busy || member.id === currentUserId}
                  onChange={(event) => onRoleChange(member, event.target.value as 'ADMIN' | 'EMPLOYEE')}
                  aria-label={`Role for ${member.name}`}
                  title={member.id === currentUserId ? 'You cannot change your own role' : 'Change role'}
                >
                  <option value="EMPLOYEE">Employee</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </span>
              <span>{member.role === 'ADMIN' ? 'Read, create, update, flag, delete' : 'Read and flag shipments'}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
