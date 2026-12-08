import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MESES_2026 } from '@/lib/types'
import { calcularCuotas } from '@/lib/cuotas'

export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get('codigo')?.toUpperCase()

  if (!codigo) {
    return NextResponse.json({ error: 'Código requerido' }, { status: 400 })
  }

  const { data: alumno, error } = await supabase
    .from('alumnos')
    .select('id, nombre')
    .eq('codigo_apoderado', codigo)
    .eq('activo', true)
    .single()

  if (error || !alumno) {
    return NextResponse.json({ error: 'Código no encontrado. Verifica que esté escrito correctamente.' }, { status: 404 })
  }

  const { data: configRows } = await supabase
    .from('config')
    .select('clave, valor')
    .in('clave', ['cuota_mensual'])

  const cuotaMensual = parseInt(configRows?.find(r => r.clave === 'cuota_mensual')?.valor ?? '2000', 10)

  const { data: pagos } = await supabase
    .from('movimientos')
    .select('fecha, monto')
    .eq('alumno_id', alumno.id)
    .eq('categoria', 'Cuotas')
    .gt('monto', 0)
    .order('fecha', { ascending: true })

  const r = calcularCuotas((pagos ?? []).map(p => ({ monto: p.monto, categoria: 'Cuotas' })), cuotaMensual)

  const cuotas = MESES_2026.map(({ key, label }) => ({
    mes: key,
    label,
    pagado: r.mesesPagados.includes(key),
    fecha: undefined,
    parcial: key === r.mesParcial ? r.parcial : 0,
  }))

  return NextResponse.json({
    nombre: alumno.nombre,
    cuotaMensual,
    totalPagado: r.total,
    totalPendiente: r.pendiente,
    mesesPagados: r.completos,
    cuotas,
  })
}