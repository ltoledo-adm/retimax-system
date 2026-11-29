'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EstadoIntervencion, IntervencionDto } from '@retimax/shared-types';
import { AppShell } from '@/components/AppShell';
import { AuthGuard } from '@/components/AuthGuard';
import { TrabajoEmpleadoPanel } from '@/components/TrabajoEmpleadoPanel';
import { apiFetch } from '@/lib/api';

export type VistaTrabajo = 'nuevos' | 'curso' | 'finalizados';

const TITULOS: Record<VistaTrabajo, { titulo: string; texto: string; vacio: string }> = {
  nuevos: {
    titulo: 'Por empezar',
    texto: 'Trabajos que le asignaron y todavía no inicia.',
    vacio: 'No tiene trabajos nuevos. Si va a tomar una máquina, entre a Máquinas.',
  },
  curso: {
    titulo: 'En curso',
    texto: 'Registre aquí lo que hizo en el día. Finalizar es un paso aparte.',
    vacio: 'No tiene trabajos en curso.',
  },
  finalizados: {
    titulo: 'Finalizados',
    texto: 'Puede leerlos. Ya no se pueden modificar.',
    vacio: 'Todavía no tiene trabajos finalizados.',
  },
};

function entra(trabajo: IntervencionDto, vista: VistaTrabajo) {
  const estado = trabajo.estadoIntervencion;
  if (vista === 'nuevos') return estado === EstadoIntervencion.ASIGNADO;
  if (vista === 'curso') {
    return estado === EstadoIntervencion.EN_PROCESO || estado === EstadoIntervencion.RECHAZADO;
  }
  return estado === EstadoIntervencion.FINALIZADO || estado === EstadoIntervencion.APROBADO;
}

export function MisTrabajosLista({ vista }: { vista: VistaTrabajo }) {
  const [trabajos, setTrabajos] = useState<IntervencionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const copia = TITULOS[vista];

  async function load(inicial = false) {
    if (inicial) setLoading(true);
    setError('');
    try {
      setTrabajos(await apiFetch<IntervencionDto[]>('/mis-trabajos'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar');
    } finally {
      if (inicial) setLoading(false);
    }
  }

  useEffect(() => {
    void load(true);
  }, []);

  const visibles = trabajos.filter((trabajo) => entra(trabajo, vista));

  return (
    <AuthGuard empleadoOnly>
      <AppShell>
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h2 className="text-2xl font-bold">{copia.titulo}</h2>
            <p className="text-sm text-[#6c757d]">
              {copia.texto}{' '}
              {vista === 'nuevos' && (
                <Link href="/mis-maquinas" className="underline">
                  Máquinas
                </Link>
              )}
            </p>
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {loading ? (
            <p className="text-[#6c757d]">Cargando...</p>
          ) : visibles.length === 0 ? (
            <div className="rounded-xl bg-white border p-8 text-center text-[#6c757d]">{copia.vacio}</div>
          ) : (
            <div className="space-y-4">
              {visibles.map((trabajo) => (
                <TrabajoEmpleadoPanel key={trabajo.id} trabajo={trabajo} onChanged={load} />
              ))}
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
