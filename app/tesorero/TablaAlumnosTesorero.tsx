'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatCLP, MESES_2026, type Alumno, type Movimiento } from '@/lib/types'
import type { ResumenCuotas } from '@/lib/cuotas'

interface Props {
  alumnos: Alumno[]
  movimientos: Movimiento[]
  cuotaMensual: number
  resumenMap: Record<string, ResumenCuotas>
}

const hoy = new Date()
const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`
const esVencido = (mesKey: string) => mesKey < mesActual

export default function TablaAlumnosTesorero({ alumnos, movimientos, cuotaMensual, resumenMap }: Props) {
  const [expandido, setExpandido] = useState<string | null>(null)
  const [soloPendientes, setSoloPendientes] = useState(false)

  const alumnosFiltrados = soloPendientes
    ? alumnos.filter(a => (resumenMap[a.id]?.pendiente ?? 0) > 0)
    : alumnos

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setSoloPendientes(v => !v)}
          style={{
            padding: '0.3rem 0.75rem', borderRadius: '9999px', border: '1px solid',
            fontSize: '0.8rem', fontFamily: 'var(--font-body)', fontWeight: 500, cursor: 'pointer',
            borderColor: soloPendientes ? 'var(--rojo)' : 'var(--borde)',
            background: soloPendientes ? 'var(--rojo-claro)' : 'white',
            color: soloPendientes ? 'var(--rojo)' : 'var(--texto-suave)',
          }}
        >
          {soloPendientes ? '✕ Mostrando con pendientes' : 'Ver solo con pendientes'}
        </button>
        <span style={{ fontSize: '0.8rem', color: 'var(--texto-suave)' }}>
          {alumnosFiltrados.length} alumno{alumnosFiltrados.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', minWidth: '560px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--borde)' }}>
              <th style={th('left')}>Alumno</th>
              <th style={th('center')}>Pagados</th>
              <th style={th('right')}>Pagado</th>
              <th style={th('right')}>Pendiente</th>
              <th style={th('center')}>Estado</th>
              <th style={th('center')}></th>
            </tr>
          </thead>
          <tbody>
            {alumnosFiltrados.map((alumno, i) => {
              const r = resumenMap[alumno.id]
              const alDia = r.pendiente === 0
              const isOpen = expandido === alumno.id
              const movAlumno = movimientos.filter(
                m => m.alumno_id === alumno.id && m.categoria === 'Cuotas' && m.monto > 0
              )
              const vencidosSinPagar = MESES_2026.filter(
                m => esVencido(m.key) && !r.mesesPagados.includes(m.key)
              ).length

              return (
                <>
                  <tr
                    key={alumno.id}
                    onClick={() => setExpandido(isOpen ? null : alumno.id)}
                    style={{
                      borderBottom: isOpen ? 'none' : '1px solid var(--borde)',
                      background: isOpen ? 'var(--azul-claro)' : i % 2 === 0 ? 'white' : 'var(--fondo)',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ padding: '0.7rem 0.75rem', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {alumno.nombre}
                        {vencidosSinPagar > 0 && (
                          <span title={`${vencidosSinPagar} mes(es) vencido(s) sin pagar completo`}
                            style={{ fontSize: '0.7rem', fontWeight: 700, background: '#fff3cd', color: '#856404', border: '1px solid #ffc107', borderRadius: '9999px', padding: '0.1rem 0.4rem' }}>
                            ⚠ {vencidosSinPagar}
                          </span>
                        )}
                        {r.parcial > 0 && (
                          <span title={`Mes parcial: ${formatCLP(r.parcial)}`}
                            style={{ fontSize: '0.7rem', fontWeight: 700, background: 'var(--dorado-claro)', color: 'var(--dorado-oscuro)', border: '1px solid var(--dorado)', borderRadius: '9999px', padding: '0.1rem 0.4rem' }}>
                            ◑ {formatCLP(r.parcial)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', color: 'var(--texto-suave)' }}>
                      {r.completos} / {MESES_2026.length}
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'right', color: '#16a34a', fontWeight: 600 }}>
                      {formatCLP(r.total)}
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'right', color: r.pendiente > 0 ? 'var(--rojo)' : 'var(--texto-suave)', fontWeight: 600 }}>
                      {formatCLP(r.pendiente)}
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center' }}>
                      <span className={alDia ? 'badge-verde' : 'badge-rojo'}>{alDia ? 'Al día' : 'Pendiente'}</span>
                    </td>
                    <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', color: 'var(--texto-suave)', fontSize: '0.8rem' }}>
                      {isOpen ? '▲' : '▼'}
                    </td>
                  </tr>
                  {isOpen && (
                    <tr key={`${alumno.id}-det`} style={{ borderBottom: '1px solid var(--borde)' }}>
                      <td colSpan={6} style={{ padding: '0 0.75rem 1rem', background: 'var(--azul-claro)' }}>
                        <Detalle alumno={alumno} resumen={r} pagos={movAlumno} cuotaMensual={cuotaMensual} />
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Detalle({ alumno, resumen, pagos, cuotaMensual }: {
  alumno: Alumno
  resumen: ResumenCuotas
  pagos: Movimiento[]
  cuotaMensual: number
}) {
  const router = useRouter()
  const [borrando, setBorrando] = useState<string | null>(null)
  const pct = Math.round((resumen.parcial / cuotaMensual) * 100)

  async function anular(id: string) {
    if (!confirm('¿Anular este pago? Los meses se recalcularán.')) return
    setBorrando(id)
    await fetch(`/api/movimientos/${id}`, { method: 'DELETE' })
    setBorrando(null)
    router.refresh()
  }

  return (
    <div style={{ paddingTop: '0.75rem' }}>
      <p style={{ margin: '0 0 0.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--azul-oscuro)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Código: {alumno.codigo_apoderado}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.4rem', marginBottom: '0.9rem' }}>
        {MESES_2026.map(({ key, label }) => {
          if (key === resumen.mesParcial) {
            return (
              <div key={key} style={{ borderRadius: '0.4rem', overflow: 'hidden', border: '2px solid var(--dorado)', position: 'relative', minHeight: '52px' }}>
                <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to right, var(--azul) ${pct}%, #fff3cd ${pct}%)` }} />
                <div style={{ position: 'relative', zIndex: 1, padding: '0.4rem 0.6rem' }}>
                  <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: 'white', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>◑ {label}</p>
                  <p style={{ margin: 0, fontSize: '0.68rem', fontWeight: 600, color: 'var(--dorado-oscuro)' }}>{formatCLP(resumen.parcial)}</p>
                </div>
              </div>
            )
          }
          const pagado = resumen.mesesPagados.includes(key)
          const vencido = esVencido(key) && !pagado
          return (
            <div key={key} style={{
              borderRadius: '0.4rem', padding: '0.4rem 0.6rem',
              background: pagado ? 'var(--azul)' : vencido ? '#fff3cd' : 'white',
              border: `2px solid ${pagado ? 'var(--dorado)' : vencido ? '#ffc107' : 'var(--borde)'}`,
              color: pagado ? 'white' : vencido ? '#856404' : 'var(--texto-suave)',
            }}>
              <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
                {pagado ? '✓ ' : vencido ? '⚠ ' : '○ '}{label}
              </p>
              {vencido && <p style={{ margin: 0, fontSize: '0.68rem' }}>Vencido</p>}
            </div>
          )
        })}
      </div>

      <p style={{ margin: '0 0 0.4rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--azul-oscuro)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        Pagos registrados
      </p>
      {pagos.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--texto-suave)' }}>Sin pagos aún.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <tbody>
            {pagos.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--borde)' }}>
                <td style={{ padding: '0.35rem 0.5rem', color: 'var(--texto-suave)', whiteSpace: 'nowrap' }}>
                  {new Date(p.fecha + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
                </td>
                <td style={{ padding: '0.35rem 0.5rem' }}>{p.descripcion}</td>
                <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right', fontWeight: 600, color: '#16a34a' }}>
                  +{formatCLP(p.monto)}
                </td>
                <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>
                  <button onClick={() => anular(p.id)} disabled={borrando === p.id} title="Anular pago"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--rojo)', fontSize: '0.9rem' }}>
                    {borrando === p.id ? '...' : '✕'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function th(align: 'left' | 'right' | 'center'): React.CSSProperties {
  return {
    textAlign: align, padding: '0.5rem 0.75rem', fontSize: '0.72rem', fontWeight: 600,
    textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--texto-suave)', whiteSpace: 'nowrap',
  }
}