export function Progress({ value }: { value: number }) {
  return (
    <span className="progress-cell">
      <span>
        <i style={{ width: `${value}%` }} />
      </span>
      <b>{value}%</b>
    </span>
  )
}
