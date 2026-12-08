import { MESES_2026 } from './types'

export function calcularCuotas(
  movs: { monto: number; categoria: string }[],
  cuota: number
) {
  const n = MESES_2026.length
  const total = movs
    .filter(m => m.categoria === 'Cuotas' && m.monto > 0)
    .reduce((s, m) => s + m.monto, 0)
  const completos = Math.min(n, Math.floor(total / cuota))
  const parcial = completos >= n ? 0 : total - completos * cuota
  return {
    total,
    completos,
    parcial,
    pendiente: Math.max(0, n * cuota - total),
    mesesPagados: MESES_2026.slice(0, completos).map(m => m.key),
    mesParcial: parcial > 0 ? MESES_2026[completos].key : null,
  }
}

export type ResumenCuotas = ReturnType<typeof calcularCuotas>