import { useState, type FormEvent } from 'react'
import { IconX } from '@tabler/icons-react'
import type { Shipment, ShipmentInput, ShipmentPriority, ShipmentStatus } from '../types'

type Props = {
  shipment?: Shipment | null
  busy: boolean
  error?: string
  onClose: () => void
  onSubmit: (input: ShipmentInput) => Promise<void>
}

const blank: ShipmentInput = {
  shipmentId: '',
  shipperName: '',
  carrierName: '',
  pickupLocation: '',
  deliveryLocation: '',
  trackingDate: new Date().toISOString().slice(0, 16),
  rate: 0,
  cargo: '',
  driver: '',
  status: 'READY',
  eta: '',
  priority: 'MEDIUM',
  currentLocation: '',
  progress: 0,
  description: '',
}

function toShipmentInput(shipment: Shipment): ShipmentInput {
  return {
    shipmentId: shipment.shipmentId,
    shipperName: shipment.shipperName,
    carrierName: shipment.carrierName,
    pickupLocation: shipment.pickupLocation,
    deliveryLocation: shipment.deliveryLocation,
    trackingDate: shipment.trackingDate.slice(0, 16),
    rate: shipment.rate,
    cargo: shipment.cargo,
    driver: shipment.driver,
    status: shipment.status,
    eta: shipment.eta,
    priority: shipment.priority,
    currentLocation: shipment.currentLocation,
    progress: shipment.progress,
    description: shipment.description,
  }
}

export function ShipmentForm({ shipment, busy, error, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<ShipmentInput>(
    shipment ? toShipmentInput(shipment) : blank,
  )

  function set<K extends keyof ShipmentInput>(key: K, value: ShipmentInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    await onSubmit({ ...form, trackingDate: new Date(form.trackingDate).toISOString() })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="shipment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shipment-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <p className="kicker">{shipment ? shipment.shipmentId : 'New record'}</p>
            <h2 id="shipment-form-title">{shipment ? 'Edit shipment' : 'Add shipment'}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close form">
            <IconX size={20} stroke={1.8} />
          </button>
        </header>

        <form className="shipment-form" onSubmit={submit}>
          <div className="form-grid">
            <label>Shipment ID<input value={form.shipmentId} onChange={(e) => set('shipmentId', e.target.value)} required /></label>
            <label>Shipper<input value={form.shipperName} onChange={(e) => set('shipperName', e.target.value)} required /></label>
            <label>Carrier<input value={form.carrierName} onChange={(e) => set('carrierName', e.target.value)} required /></label>
            <label>Cargo<input value={form.cargo} onChange={(e) => set('cargo', e.target.value)} required /></label>
            <label>Pickup location<input value={form.pickupLocation} onChange={(e) => set('pickupLocation', e.target.value)} required /></label>
            <label>Delivery location<input value={form.deliveryLocation} onChange={(e) => set('deliveryLocation', e.target.value)} required /></label>
            <label>Current location<input value={form.currentLocation} onChange={(e) => set('currentLocation', e.target.value)} required /></label>
            <label>Driver<input value={form.driver} onChange={(e) => set('driver', e.target.value)} required /></label>
            <label>Tracking date<input type="datetime-local" value={form.trackingDate} onChange={(e) => set('trackingDate', e.target.value)} required /></label>
            <label>Rate<input type="number" min="0" step="0.01" value={form.rate} onChange={(e) => set('rate', Number(e.target.value))} required /></label>
            <label>Status
              <select value={form.status} onChange={(e) => set('status', e.target.value as ShipmentStatus)}>
                <option value="READY">Ready</option><option value="IN_TRANSIT">In transit</option>
                <option value="AT_HUB">At hub</option><option value="DELAYED">Delayed</option>
                <option value="DELIVERED">Delivered</option>
              </select>
            </label>
            <label>Priority
              <select value={form.priority} onChange={(e) => set('priority', e.target.value as ShipmentPriority)}>
                <option value="LOW">Low</option><option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option><option value="CRITICAL">Critical</option>
              </select>
            </label>
            <label>ETA<input value={form.eta} onChange={(e) => set('eta', e.target.value)} required /></label>
            <label>Progress<input type="number" min="0" max="100" value={form.progress} onChange={(e) => set('progress', Number(e.target.value))} required /></label>
          </div>
          <label>Description<textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} required /></label>
          {error ? <div className="form-error" role="alert">{error}</div> : null}
          <footer className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save shipment'}</button>
          </footer>
        </form>
      </section>
    </div>
  )
}
