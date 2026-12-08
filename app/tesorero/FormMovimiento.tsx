'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CATEGORIAS, MESES_2026, formatCLP, type Alumno, type Categoria } from '@/lib/types'

interface Props {
  alumnos: Alumno[]
  pagadoMap: Record<string, number>
  cuotaMensual: number
}

export default function FormMovimiento({ alumnos, pagadoMap, cuotaMensual }: Props) {
  const router = useRouter()
  const [tipo, setTipo] = useState<'ingreso' | 'gasto'>('ingreso')
  const [categoria, setCategoria] = useState<Categoria>('Cuotas')
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [descripcion, setDescripcion] = useState('')
  const [monto, setMonto] = useState('')
  const [alumnoId, setAlumnoId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)

  const esCuota = categoria === 'Cuotas' && tipo === 'ingreso'
  const montoNum = Number(monto) || 0

  // Vista previa de cómo quedará el alumno con este pago
  const totalActual = alumnoId ? (pagadoMap[alumnoId] ?? 0) : 0
  const totalNuevo = totalActual + montoNum
  const n = MESES_2026.length
  const completos = Math.min(n, Math.floor(totalNuevo / cuotaMensual))
  const parcial = completos >= n ? 0 : totalNuevo - completos * cuotaMensual
  const excede = totalNuevo > n * cuotaMensual

  function resetForm() {
    setDescripcion('')
    setMonto('')
    setAlumnoId('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setOk(false)

    if (esCuota) {
      if (!alumnoId) { setError('Selecciona el alumno'); return }
    } else if (!descripcion.trim()) {
      setError('Ingresa una descripción'); return
    }
    if (!monto || isNaN(Number(monto)) || Number(monto) <= 0) {
      setError('Ingresa un monto válido'); return
    }

    setLoading(true)
    const alumno = alumnos.find(a => a.id === alumnoId)
    const montoFinal = tipo === 'gasto' ? -Math.abs(Number(monto)) : Math.abs(Number(monto))

    const res = await fetch('/api/movimientos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fecha,
        categoria,
        descripcion: esCuota ? `Pago cuotas — ${alumno?.nombre}` : descripcion.trim(),
        monto: montoFinal,
        alumno_id: alumnoId || null,
        mes_cuota: null,
      }),
    })
    setLoading(false)
    if (!res.ok) {
      const d = await res.json()
      setError(d.error ?? 'Error al guardar')
      return
    }
    setOk(true)
    resetForm()
    router.refresh()
    setTimeout(() => setOk(false), 4000)
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        {(['ingreso', 'gasto'] as const).map(t => (
          <button key={t} type="button"
            onClick={() => { setTipo(t); if (t === 'gasto') setCategoria('Materiales') }}
            style={{
              flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '2px solid',
              fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
              transition: 'all 0.15s',
              borderColor: tipo === t ? (t === 'ingreso' ? '#16a34a' : 'var(--rojo)') : 'var(--borde)',
              background: tipo === t ? (t === 'ingreso' ? '#dcfce7' : 'var(--rojo-claro)') : 'white',
              color: tipo === t ? (t === 'ingreso' ? '#14532d' : 'var(--rojo)') : 'var(--texto-suave)',
            }}>
            {t === 'ingreso' ? '↑ Ingreso' : '↓ Gasto'}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <div>
          <label>Categoría</label>
          <select value={categoria} onChange={e => setCategoria(e.target.value as Categoria)}>
            {CATEGORIAS.filter(c => tipo === 'ingreso' ? true : c !== 'Cuotas').map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Fecha de pago</label>
          <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
        </div>
        <div>
          <label>Monto ($)</label>
          <input type="number" value={monto} onChange={e => setMonto(e.target.value)}
            placeholder={esCuota ? '5000' : '2000'} min="1" />
        </div>
      </div>

      {tipo === 'ingreso' && (
        <div style={{ marginBottom: '0.75rem' }}>
          <label>Alumno {esCuota ? '' : '(opcional)'}</label>
          <select value={alumnoId} onChange={e => setAlumnoId(e.target.value)}>
            <option value="">Sin alumno asociado</option>
            {alumnos.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        </div>
      )}

      {esCuota && alumnoId && montoNum > 0 && (
        <div style={{
          marginBottom: '0.75rem', padding: '0.65rem 1rem', borderRadius: '0.5rem',
          border: '1px solid', borderColor: parcial > 0 ? 'var(--dorado)' : '#bbf7d0',
          background: parcial > 0 ? 'var(--dorado-claro)' : '#f0fdf4',
          fontSize: '0.88rem', color: '#14532d',
        }}>
          Llevaba <strong>{formatCLP(totalActual)}</strong> → con este pago quedará en{' '}
          <strong>{formatCLP(totalNuevo)}</strong>:{' '}
          <strong>{completos} {completos === 1 ? 'mes completo' : 'meses completos'}</strong>
          {parcial > 0 && <> + <strong>{formatCLP(parcial)}</strong> del mes de {MESES_2026[completos].label}</>}
          {excede && (
            <span style={{ color: 'var(--rojo)', display: 'block', marginTop: '0.25rem' }}>
              ⚠ Supera el total anual ({formatCLP(n * cuotaMensual)}).
            </span>
          )}
        </div>
      )}

      {!esCuota && (
        <div style={{ marginBottom: '0.75rem' }}>
          <label>Descripción</label>
          <input type="text" value={descripcion} onChange={e => setDescripcion(e.target.value)}
            placeholder="Ej: Materiales para acto" />
        </div>
      )}

      {error && <p style={{ color: 'var(--rojo)', fontSize: '0.85rem', margin: '0 0 0.75rem' }}>{error}</p>}
      {ok && <p style={{ color: '#16a34a', fontSize: '0.85rem', margin: '0 0 0.75rem', fontWeight: 600 }}>✓ Movimiento registrado correctamente</p>}

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? 'Guardando...' : esCuota && montoNum > 0 ? `Registrar pago de ${formatCLP(montoNum)}` : 'Registrar movimiento'}
      </button>
    </form>
  )
}