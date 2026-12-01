'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EstadoMaquina, MaquinaDto } from '@retimax/shared-types';
import { AppShell } from '@/components/AppShell';
import { AuthGuard } from '@/components/AuthGuard';
import { apiFetch, imageUrl } from '@/lib/api';
import { ESTADO_COLORS, ESTADO_LABELS } from '@/lib/labels';
import { maquinaDetalleLinea, maquinaNombrePrincipal } from '@/lib/maquina-display';

type ViewMode = 'grid' | 'list';

export default function MaquinasList() {
  const searchParams = useSearchParams();
  const estadoFilter = searchParams.get('estado') as EstadoMaquina | null;
  const [maquinas, setMaquinas] = useState<MaquinaDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function eliminarMaquina(m: MaquinaDto) {
    const ok = confirm(
      `¿Eliminar "${maquinaNombrePrincipal(m)}"? Se borran también sus fotos y los registros ligados a esta máquina.`,
    );
    if (!ok) return;
    setDeletingId(m.id);
    try {
      await apiFetch(`/maquinas/${m.id}`, { method: 'DELETE' });
      setMaquinas((prev) => prev.filter((item) => item.id !== m.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo eliminar la máquina');
    } finally {
      setDeletingId(null);
    }
  }

  useEffect(() => {
    const query = estadoFilter ? `?estado=${estadoFilter}` : '';
    apiFetch<MaquinaDto[]>(`/maquinas${query}`)
      .then(setMaquinas)
      .finally(() => setLoading(false));
  }, [estadoFilter]);

  const filtered = useMemo(() => {
    const base = estadoFilter ? maquinas : maquinas.filter((m) => m.estado !== EstadoMaquina.VENDIDA);
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (m) =>
        m.nombre.toLowerCase().includes(q) ||
        m.tipo.toLowerCase().includes(q) ||
        m.marca.toLowerCase().includes(q) ||
        m.modelo.toLowerCase().includes(q) ||
        m.contenedor?.toLowerCase().includes(q) ||
        m.proveedor?.nombre.toLowerCase().includes(q) ||
        ESTADO_LABELS[m.estado].toLowerCase().includes(q),
    );
  }, [maquinas, search, estadoFilter]);

  return (
    <AuthGuard adminOnly>
      <AppShell>
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold">Máquinas</h2>
              {estadoFilter ? (
                <p className="text-[#6c757d]">
                  Filtrado: {ESTADO_LABELS[estadoFilter]}{' '}
                  <Link href="/maquinas" className="underline">
                    Ver en proceso
                  </Link>
                </p>
              ) : (
                <p className="text-[#6c757d]">
                  Las vendidas están aparte.{' '}
                  <Link href="/maquinas?estado=VENDIDA" className="underline">
                    Ver vendidas
                  </Link>
                </p>
              )}
              <p className="text-sm text-[#6c757d]">{filtered.length} resultado(s)</p>
            </div>
            <Link
              href="/maquinas/nueva"
              className="rounded-lg bg-[#f5c842] px-5 py-2.5 font-semibold text-[#1a1a1a] text-center"
            >
              + Registrar máquina
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, marca, modelo, proveedor o estado..."
              className="flex-1 rounded-lg border px-4 py-2.5"
            />
            <div className="flex rounded-lg border overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-4 py-2 text-sm ${viewMode === 'grid' ? 'bg-[#1a1a1a] text-white' : 'bg-white'}`}
              >
                Mosaico
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 text-sm border-l ${viewMode === 'list' ? 'bg-[#1a1a1a] text-white' : 'bg-white'}`}
              >
                Detalle
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-[#6c757d]">Cargando...</p>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center border">
              <p className="text-[#6c757d]">No se encontraron máquinas</p>
            </div>
          ) : (
            <>
            <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${viewMode === 'list' ? 'md:hidden' : ''}`}>
              {filtered.map((m) => {
                const thumb = m.imagenes?.[0]?.thumbnailUrl;
                return (
                  <div
                    key={m.id}
                    className="rounded-xl bg-white border overflow-hidden"
                  >
                    <Link href={`/maquinas/${m.id}`} className="block">
                      <div className="h-44 sm:h-40 bg-gray-100 flex items-center justify-center">
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageUrl(thumb)}
                            alt={m.nombre}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[#6c757d] text-sm">Sin imagen</span>
                        )}
                      </div>
                    </Link>
                    <div className="p-4">
                      <Link href={`/maquinas/${m.id}`} className="block min-w-0">
                        <h3 className="font-semibold text-base break-words">{maquinaNombrePrincipal(m)}</h3>
                        <p className="text-sm text-[#6c757d] mt-0.5 break-words">{maquinaDetalleLinea(m)}</p>
                        {m.contenedor?.trim() && (
                          <p className="text-sm mt-1 break-words">Contenedor: {m.contenedor}</p>
                        )}
                        {(m.revisoresEnCurso?.length || m.tomadaPor) && (
                          <p className="text-xs font-medium text-amber-800 mt-1 break-words">
                            En curso:{' '}
                            {m.revisoresEnCurso?.length
                              ? m.revisoresEnCurso.map((r) => r.nombreCompleto).join(', ')
                              : m.tomadaPor?.nombreCompleto}
                          </p>
                        )}
                        <span
                          className={`inline-block mt-2 text-xs text-white px-2 py-1 rounded-full ${ESTADO_COLORS[m.estado]}`}
                        >
                          {ESTADO_LABELS[m.estado]}
                        </span>
                      </Link>
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <p className="text-xs text-[#6c757d]">{m.proveedor?.nombre ?? '—'}</p>
                        <button
                          type="button"
                          disabled={deletingId === m.id}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            void eliminarMaquina(m);
                          }}
                          className="text-xs text-red-700 underline disabled:opacity-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {viewMode === 'list' && (
            <div className="hidden md:block rounded-xl bg-white border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b text-left">
                  <tr>
                    <th className="p-3 w-16" />
                    <th className="p-3">Nombre</th>
                    <th className="p-3">Detalle</th>
                    <th className="p-3">Proveedor</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Precio USD</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => {
                    const thumb = m.imagenes?.[0]?.thumbnailUrl;
                    return (
                      <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="p-3">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageUrl(thumb)}
                              alt=""
                              className="h-10 w-10 rounded object-cover"
                            />
                          ) : (
                            <span className="text-xs text-[#6c757d]">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          <Link href={`/maquinas/${m.id}`} className="font-medium hover:text-[#f5c842]">
                            {maquinaNombrePrincipal(m)}
                          </Link>
                        </td>
                        <td className="p-3 text-[#6c757d]">{maquinaDetalleLinea(m)}</td>
                        <td className="p-3 text-[#6c757d]">{m.proveedor?.nombre ?? '—'}</td>
                        <td className="p-3">
                          <span
                            className={`text-xs text-white px-2 py-0.5 rounded-full ${ESTADO_COLORS[m.estado]}`}
                          >
                            {ESTADO_LABELS[m.estado]}
                          </span>
                        </td>
                        <td className="p-3">
                          {m.precioVentaUsd ? `$${m.precioVentaUsd}` : '—'}
                          {(m.revisoresEnCurso?.length || m.tomadaPor) && (
                            <p className="text-xs text-amber-800">
                              En curso:{' '}
                              {m.revisoresEnCurso?.length
                                ? m.revisoresEnCurso.map((r) => r.nombreCompleto).join(', ')
                                : m.tomadaPor?.nombreCompleto}
                            </p>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            disabled={deletingId === m.id}
                            onClick={() => void eliminarMaquina(m)}
                            className="text-xs text-red-700 underline disabled:opacity-50"
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
            </>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
