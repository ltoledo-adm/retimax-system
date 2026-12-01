'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EstadoMaquina } from '@retimax/shared-types';
import { AppShell } from '@/components/AppShell';
import { AuthGuard } from '@/components/AuthGuard';
import { apiFetch, imageUrl } from '@/lib/api';
import { ESTADO_COLORS, ESTADO_LABELS } from '@/lib/labels';

type Ficha = {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  estado: EstadoMaquina;
  thumbnailUrl?: string | null;
  revisores: { id: string; nombre: string }[];
  esMia: boolean;
};

export default function MisMaquinasPage() {
  const [q, setQ] = useState('');
  const [filas, setFilas] = useState<Ficha[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(texto = q) {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<Ficha[]>(
        `/mis-trabajos/maquinas${texto.trim() ? `?q=${encodeURIComponent(texto.trim())}` : ''}`,
      );
      setFilas(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load('');
  }, []);

  return (
    <AuthGuard empleadoOnly>
      <AppShell>
        <div className="max-w-3xl mx-auto space-y-4">
          <div>
            <h2 className="text-2xl font-bold">Máquinas</h2>
            <p className="text-sm text-[#6c757d]">
              Busque por marca o modelo y deslice la lista. Si un compañero ya la está revisando, usted también puede hacer la suya.
            </p>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void load(q);
            }}
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por marca, modelo o nombre"
              className="flex-1 rounded-lg border px-3 py-2"
            />
            <button type="submit" className="rounded-lg bg-[#1a1a1a] text-white px-4 py-2 text-sm font-semibold">
              Buscar
            </button>
          </form>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {loading ? (
            <p className="text-[#6c757d]">Cargando...</p>
          ) : filas.length === 0 ? (
            <p className="text-[#6c757d]">No hay máquinas con esa marca, modelo o nombre.</p>
          ) : (
            <div className="space-y-3">
              {filas.map((m) => (
                <Link
                  key={m.id}
                  href={`/mis-maquinas/${m.id}`}
                  className="block w-full text-left rounded-xl bg-white border p-4 hover:border-[#f5c842]"
                >
                  <span className="flex gap-3">
                    {m.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imageUrl(m.thumbnailUrl)} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover bg-gray-100" />
                    ) : (
                      <span className="h-16 w-16 shrink-0 rounded-lg bg-gray-100" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold break-words">{m.nombre}</span>
                      <span className="block text-sm text-[#1a1a1a] mt-0.5 break-words">
                        {[m.marca, m.modelo].filter((parte) => parte?.trim()).join(' · ') || 'Sin marca ni modelo'}
                      </span>
                      <span className="block text-xs text-[#6c757d] mt-0.5 break-words">
                        {m.revisores.length
                          ? `${m.esMia ? 'Su revisión está abierta. ' : ''}Revisan: ${m.revisores.map((r) => r.nombre).join(', ')}`
                          : 'Disponible'}
                      </span>
                      <span className={`inline-block mt-2 text-xs text-white px-2 py-1 rounded-full ${ESTADO_COLORS[m.estado]}`}>
                        {ESTADO_LABELS[m.estado]}
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
