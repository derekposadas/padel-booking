import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Sun, Warehouse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api/api'
import { ApiError } from '../../api/client'
import type { Court, CourtRequest } from '../../api/types'
import { ErrorState, Spinner } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { formatMoney } from '../../lib/format'

export function CourtsPage() {
  const courts = useQuery({ queryKey: ['admin', 'courts'], queryFn: api.admin.courts })
  const [editing, setEditing] = useState<Court | 'new' | null>(null)

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Instalaciones</span>
          <h1>Pistas y tarifas</h1>
          <p className="muted">Las pistas desactivadas no aparecen para los jugadores, pero conservan su historial.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={17} /> Nueva pista
        </button>
      </header>

      {courts.isPending && <Spinner />}
      {courts.isError && <ErrorState error={courts.error} onRetry={() => courts.refetch()} />}

      <div className="admin-courts">
        {courts.data?.map((court) => (
          <article key={court.id} className={`card admin-court ${court.active ? '' : 'is-inactive'}`}>
            <header>
              <h2>{court.name}</h2>
              {court.active ? <span className="badge badge-accent">Activa</span> : <span className="badge badge-neutral">Inactiva</span>}
            </header>
            <p className="muted admin-court-type">
              {court.indoor ? <Warehouse size={15} /> : <Sun size={15} />} {court.indoor ? 'Cubierta' : 'Exterior'}
            </p>
            {court.description && <p className="muted">{court.description}</p>}
            <dl className="prices">
              <div>
                <dt>Tarifa normal</dt>
                <dd>{formatMoney(court.price)}</dd>
              </div>
              <div>
                <dt>Hora punta</dt>
                <dd>{formatMoney(court.peakPrice)}</dd>
              </div>
            </dl>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(court)}>
              <Pencil size={15} /> Editar
            </button>
          </article>
        ))}
      </div>

      {editing && <CourtFormModal court={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function CourtFormModal({ court, onClose }: { court: Court | null; onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CourtRequest>({
    name: court?.name ?? '',
    description: court?.description ?? '',
    indoor: court?.indoor ?? true,
    price: court?.price ?? 20,
    peakPrice: court?.peakPrice ?? 28,
    active: court?.active ?? true,
  })

  const save = useMutation({
    mutationFn: () => (court ? api.admin.updateCourt(court.id, form) : api.admin.createCourt(form)),
    onSuccess: (saved) => {
      toast(court ? `${saved.name} actualizada` : `${saved.name} creada`)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['courts'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
      onClose()
    },
  })

  const fieldErrors = save.error instanceof ApiError ? save.error.fieldErrors : {}
  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <Modal
      title={court ? `Editar ${court.name}` : 'Nueva pista'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="court-form" className="btn btn-primary" disabled={save.isPending || !form.name.trim()}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id="court-form" className="form" onSubmit={onSubmit} noValidate>
        <label className={`field ${fieldErrors.name ? 'has-error' : ''}`}>
          <span>Nombre</span>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} />
          {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
        </label>
        <label className="field">
          <span>Descripción</span>
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
        </label>
        <div className="form-row">
          <label className={`field ${fieldErrors.price ? 'has-error' : ''}`}>
            <span>Tarifa normal (€)</span>
            <input type="number" min={0} step={0.5} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
          </label>
          <label className={`field ${fieldErrors.peakPrice ? 'has-error' : ''}`}>
            <span>Hora punta (€)</span>
            <input type="number" min={0} step={0.5} value={form.peakPrice} onChange={(e) => setForm({ ...form, peakPrice: Number(e.target.value) })} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.indoor} onChange={(e) => setForm({ ...form, indoor: e.target.checked })} />
          <span>Pista cubierta</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          <span>Disponible para reservar</span>
        </label>
        {save.isError && Object.keys(fieldErrors).length === 0 && (
          <p className="form-error" role="alert">
            {save.error.message}
          </p>
        )}
      </form>
    </Modal>
  )
}
