import { IconDotsVertical, IconEdit, IconFlag, IconTrash } from '@tabler/icons-react'
import type { Shipment } from '../../types'

export function ActionMenu({
  shipment,
  isAdmin,
  open,
  setOpen,
  onEdit,
  onFlag,
  onDelete,
}: {
  shipment: Shipment
  isAdmin: boolean
  open: boolean
  setOpen: (open: boolean) => void
  onEdit: () => void
  onFlag: () => void
  onDelete: () => void
}) {
  return (
    <div className="action-wrap">
      <button
        className="icon-button compact"
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          setOpen(!open)
        }}
        aria-label={`Actions for ${shipment.shipmentId}`}
        aria-expanded={open}
      >
        <IconDotsVertical size={18} />
      </button>
      {open ? (
        <div className="action-menu" onClick={(event) => event.stopPropagation()}>
          {isAdmin ? (
            <button type="button" onClick={onEdit}>
              <IconEdit size={16} /> Edit
            </button>
          ) : null}
          <button type="button" onClick={onFlag}>
            <IconFlag size={16} /> {shipment.flagged ? 'Unflag' : 'Flag'}
          </button>
          {isAdmin ? (
            <button className="danger" type="button" onClick={onDelete}>
              <IconTrash size={16} /> Delete
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
