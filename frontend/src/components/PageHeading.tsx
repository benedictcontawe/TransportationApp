import type { ReactNode } from 'react'

export function PageHeading({
  kicker,
  title,
  copy,
  action,
}: {
  kicker: string
  title: string
  copy: string
  action?: ReactNode
}) {
  return (
    <section className="page-heading">
      <div>
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="muted">{copy}</p>
      </div>
      {action ? <aside className="page-actions">{action}</aside> : null}
    </section>
  )
}
