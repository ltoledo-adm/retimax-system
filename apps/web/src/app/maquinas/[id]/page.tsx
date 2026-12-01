'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  EmpleadoDto,
  EstadoIntervencion,
  EstadoMaquina,
  EtapaImagen,
  MaquinaDto,
  Moneda,
  ProveedorDto,
  TipoIntervencion,
} from '@retimax/shared-types';
import { AppShell } from '@/components/AppShell';
import { AvancesList } from '@/components/AvancesList';
import { AuthGuard } from '@/components/AuthGuard';
import { AudioNoteRecorder } from '@/components/AudioNoteRecorder';
import { DiagnosticoPanel } from '@/components/DiagnosticoPanel';
import { EstadoPipeline, getPipelineForMaquina } from '@/components/EstadoPipeline';
import { MantenimientoPanel } from '@/components/MantenimientoPanel';
import { PreciosListaVentaPanel } from '@/components/PreciosListaVentaPanel';
import { PhotoGallery } from '@/components/PhotoGallery';
import { ImagePicker } from '@/components/ImagePicker';
import { apiFetch } from '@/lib/api';
import { prepararFotos } from '@/lib/preparar-foto';
import { formatFecha, formatDateTime } from '@/lib/dates';
import { maquinaDetalleLinea, maquinaNombreConMarca, maquinaNombrePrincipal } from '@/lib/maquina-display';
import {
  AREA_LABELS,
  ESTADO_COLORS,
  ESTADO_LABELS,
  TIPO_INTERVENCION_LABELS,
} from '@/lib/labels';
import { esPendienteAprobacion } from '@/lib/intervencion-status';
import { formatoPrecioCompra, MONEDA_OPCIONES } from '@/lib/moneda';

function estadoAnteriorDe(estado: EstadoMaquina, esReserva?: boolean): EstadoMaquina | null {
  const pipeline = getPipelineForMaquina(estado, esReserva);
  const i = pipeline.indexOf(estado);
  return i > 0 ? pipeline[i - 1] : null;
}

export default function MaquinaDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [maquina, setMaquina] = useState<MaquinaDto | null>(null);
  const [empleados, setEmpleados] = useState<EmpleadoDto[]>([]);
  const [proveedores, setProveedores] = useState<ProveedorDto[]>([]);
  const [editing, setEditing] = useState(false);
  const [volverAtras, setVolverAtras] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [editNombre, setEditNombre] = useState('');
  const [editTipo, setEditTipo] = useState('');
  const [editMarca, setEditMarca] = useState('');
  const [editModelo, setEditModelo] = useState('');
  const [editContenedor, setEditContenedor] = useState('');
  const [editAnio, setEditAnio] = useState('');
  const [editProveedorId, setEditProveedorId] = useState('');
  const [editDescripcion, setEditDescripcion] = useState('');

  const [fechaDespacho, setFechaDespacho] = useState('');
  const [fechaLlegadaEst, setFechaLlegadaEst] = useState('');
  const [fechaRecibida, setFechaRecibida] = useState('');
  const [recepcionDesc, setRecepcionDesc] = useState('');
  const [motivoDirecto, setMotivoDirecto] = useState('');
  const [verHistorial, setVerHistorial] = useState(false);
  const [fotosLlegada, setFotosLlegada] = useState<File[]>([]);

  const [precioCompraUsd, setPrecioCompraUsd] = useState('');
  const [precioVentaUsd, setPrecioVentaUsd] = useState('');
  const [monedaCompra, setMonedaCompra] = useState<Moneda>(Moneda.USD);

  function syncForm(data: MaquinaDto) {
    setEditNombre(data.nombre);
    setEditTipo(data.tipo);
    setEditMarca(data.marca);
    setEditModelo(data.modelo);
    setEditContenedor(data.contenedor ?? '');
    setEditAnio(data.anio != null ? String(data.anio) : '');
    setEditProveedorId(data.proveedorId);
    setEditDescripcion(data.descripcionAcordada ?? data.descripcionLlegada ?? '');
    setRecepcionDesc(data.descripcionLlegada ?? '');
    setFechaDespacho(data.fechaDespacho?.slice(0, 10) ?? '');
    setFechaLlegadaEst(data.fechaLlegadaEstimada?.slice(0, 10) ?? '');
    setFechaRecibida(data.fechaLlegadaReal?.slice(0, 10) ?? '');
    setPrecioCompraUsd(data.precioCompraUsd ?? '');
    setPrecioVentaUsd(data.precioVentaUsd ?? '');
    setMonedaCompra(data.monedaCompra ?? Moneda.USD);
  }

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [data, emps, provs] = await Promise.all([
        apiFetch<MaquinaDto>(`/maquinas/${params.id}`),
        apiFetch<EmpleadoDto[]>('/empleados'),
        apiFetch<ProveedorDto[]>('/proveedores'),
      ]);
      setMaquina(data);
      setEmpleados(emps.filter((e) => e.activo));
      setProveedores(provs);
      if (!silent) syncForm(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar máquina');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [params.id]);

  useEffect(() => {
    if (maquina?.estado !== EstadoMaquina.EN_MANTENIMIENTO) return;
    const timer = setInterval(() => load(true), 15000);
    return () => clearInterval(timer);
  }, [maquina?.estado, params.id]);

  const estado = maquina?.estado;
  const acordada = maquina?.descripcionAcordada ?? maquina?.descripcionLlegada;
  const esReserva = maquina?.esReserva ?? maquina?.estado === EstadoMaquina.RESERVADA;
  const estadoPrevio = estado ? estadoAnteriorDe(estado, esReserva) : null;

  const asignacionesDiagnostico = useMemo(
    () =>
      maquina?.intervenciones?.filter(
        (i) =>
          i.tipo === TipoIntervencion.DIAGNOSTICO_INICIAL &&
          i.estadoIntervencion !== EstadoIntervencion.CANCELADO,
      ) ?? [],
    [maquina?.intervenciones],
  );

  const intervencionesMantenimiento = useMemo(
    () =>
      maquina?.intervenciones?.filter(
        (i) =>
          i.tipo === TipoIntervencion.TRABAJO_REALIZADO &&
          i.estadoIntervencion !== EstadoIntervencion.CANCELADO,
      ) ?? [],
    [maquina?.intervenciones],
  );

  const notaDiagnostico = useMemo(
    () =>
      maquina?.intervenciones?.find(
        (i) =>
          i.tipo === TipoIntervencion.OBSERVACION_ADICIONAL &&
          i.estadoIntervencion !== EstadoIntervencion.CANCELADO,
      ) ?? null,
    [maquina?.intervenciones],
  );

  const trabajosPendientesAprobacion = useMemo(
    () => intervencionesMantenimiento.filter((i) => esPendienteAprobacion(i)),
    [intervencionesMantenimiento],
  );

  const todosTrabajosAprobados =
    intervencionesMantenimiento.length > 0 &&
    intervencionesMantenimiento.every(
      (i) => i.estadoIntervencion === EstadoIntervencion.APROBADO,
    );

  async function uploadPhotos(etapa: EtapaImagen, files: File[]) {
    setUploading(true);
    setError('');
    try {
      const prepared = await prepararFotos(files);
      const form = new FormData();
      prepared.forEach((f) => form.append('files', f));
      form.append('etapa', etapa);
      await apiFetch(`/maquinas/${params.id}/imagenes/lote`, { method: 'POST', body: form });
      await load(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir fotos');
    } finally {
      setUploading(false);
    }
  }

  async function handleTransito(e: FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/transito`, {
        method: 'POST',
        body: JSON.stringify({
          fechaDespacho,
          fechaLlegadaEstimada: fechaLlegadaEst || undefined,
        }),
      });
      setVolverAtras(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar tránsito');
    } finally {
      setActionLoading(false);
    }
  }

  async function saltarA(destino: EstadoMaquina) {
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/saltar`, {
        method: 'POST',
        body: JSON.stringify({ estado: destino }),
      });
      setVolverAtras(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmarRecibida() {
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/recibida`, {
        method: 'POST',
        body: JSON.stringify({ fechaLlegadaReal: fechaRecibida || undefined }),
      });
      setVolverAtras(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al marcar recibida');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRecepcion(e: FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    try {
      const prepared = await prepararFotos(fotosLlegada);
      const form = new FormData();
      form.append('descripcionLlegada', recepcionDesc);
      if (fechaRecibida) form.append('fechaLlegadaReal', fechaRecibida);
      prepared.forEach((f) => form.append('files', f));
      await apiFetch(`/maquinas/${params.id}/recepcion`, { method: 'POST', body: form });
      setFotosLlegada([]);
      setVolverAtras(false);
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar recepción';
      setError(msg);
      if (msg.includes('ya quedó guardada')) await load();
    } finally {
      setActionLoading(false);
    }
  }

  async function savePrecio(compra: string, venta: string, moneda: Moneda) {
    setError('');
    await apiFetch(`/maquinas/${params.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        precioCompraUsd: compra || null,
        monedaCompra: moneda,
        precioVentaUsd: venta || undefined,
      }),
    });
    await load();
  }

  async function pasarListaParaVenta() {
    await cambiarEstado(EstadoMaquina.LISTA_PARA_VENTA, 'Trabajo validado');
    if (maquina) notifyListaParaVenta(maquinaNombreConMarca(maquina));
  }

  async function pasarDirectoAVenta() {
    if (motivoDirecto.trim().length < 3) {
      setError('Indique por qué pasa directo a venta');
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/venta-directa`, {
        method: 'POST',
        body: JSON.stringify({ motivo: motivoDirecto.trim() }),
      });
      if (maquina) notifyListaParaVenta(maquinaNombreConMarca(maquina));
      setMotivoDirecto('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al pasar a venta');
    } finally {
      setActionLoading(false);
    }
  }

  async function omitirMantenimiento(motivo: string) {
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/mantenimiento/omitir`, {
        method: 'POST',
        body: JSON.stringify({ motivo }),
      });
      if (maquina) notifyListaParaVenta(maquinaNombreConMarca(maquina));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al omitir mantenimiento');
    } finally {
      setActionLoading(false);
    }
  }

  function notifyListaParaVenta(nombre: string) {
    window.alert(
      `La máquina "${nombre}" está lista para la venta. Puede pasar al módulo de Ventas para realizar la operación.`,
    );
  }

  async function cambiarEstado(nuevoEstado: EstadoMaquina, motivo?: string) {
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: nuevoEstado, motivo }),
      });
      setVolverAtras(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar estado');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleVolverAtras() {
    if (!estadoPrevio) return;
    await cambiarEstado(estadoPrevio, 'Retroceso al estado anterior');
  }

  async function saveEdicion(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          nombre: editNombre,
          tipo: editTipo.trim(),
          marca: editMarca.trim(),
          modelo: editModelo.trim(),
          contenedor: editContenedor.trim() || null,
          anio: editAnio.trim() ? Number(editAnio) : null,
          proveedorId: editProveedorId,
          descripcionLlegada: editDescripcion,
          precioCompraUsd: precioCompraUsd.trim() ? Number(precioCompraUsd).toFixed(2) : null,
          precioVentaUsd: precioVentaUsd.trim() ? Number(precioVentaUsd).toFixed(2) : null,
          monedaCompra,
        }),
      });
      setEditing(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar cambios');
    }
  }

  async function liberarMaquina() {
    if (!maquina?.tomadaPor) return;
    if (
      !confirm(
        `¿Liberar la máquina? ${maquina.tomadaPor.nombreCompleto} deja de tenerla en curso. El trabajo ya anotado se conserva.`,
      )
    ) {
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/liberar`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo liberar la máquina');
    } finally {
      setActionLoading(false);
    }
  }

  async function eliminarMaquina() {
    if (!maquina) return;
    const ok = confirm(
      `¿Eliminar "${maquinaNombrePrincipal(maquina)}"? Se borran también sus fotos, trabajos y ventas o reservas ligadas a esta máquina.`,
    );
    if (!ok) return;
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}`, { method: 'DELETE' });
      router.push('/maquinas');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la máquina');
      setActionLoading(false);
    }
  }

  async function eliminarFoto(imagenId: string) {
    if (!confirm('¿Eliminar esta foto?')) return;
    setError('');
    try {
      await apiFetch(`/maquinas/${params.id}/imagenes/${imagenId}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la foto');
    }
  }

  async function aprobarIntervencion(id: string, precioAcordado: string) {
    await apiFetch(`/intervenciones/${id}/aprobar`, {
      method: 'PATCH',
      body: JSON.stringify({
        precioMantenimientoAcordado: precioAcordado || null,
      }),
    });
    await load();
  }

  async function rechazarIntervencion(id: string) {
    const obs = prompt('Motivo del rechazo (opcional):');
    await apiFetch(`/intervenciones/${id}/rechazar`, {
      method: 'PATCH',
      body: JSON.stringify({ observaciones: obs || undefined }),
    });
    await load();
  }

  if (loading) {
    return (
      <AuthGuard adminOnly>
        <AppShell>
          <p className="text-[#6c757d]">Cargando...</p>
        </AppShell>
      </AuthGuard>
    );
  }

  if (!maquina || !estado) return null;

  return (
    <AuthGuard adminOnly>
      <AppShell>
        <div className="max-w-5xl mx-auto space-y-6 min-w-0">
          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">
              {error}
            </p>
          )}

          {/* CUADRO 1 — Datos principales + fotos + despacho */}
          <div className="rounded-xl bg-white border p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold break-words">{maquinaNombrePrincipal(maquina)}</h2>
                <p className="text-base sm:text-lg text-[#6c757d] break-words">{maquinaDetalleLinea(maquina)}</p>
                {(maquina.revisoresEnCurso?.length || maquina.tomadaPor) && (
                  <p className="text-sm font-medium text-amber-800 mt-1">
                    En curso:{' '}
                    {maquina.revisoresEnCurso?.length
                      ? maquina.revisoresEnCurso.map((r) => r.nombreCompleto).join(', ')
                      : maquina.tomadaPor?.nombreCompleto}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-sm text-white px-3 py-1 rounded-full ${ESTADO_COLORS[estado]}`}
                >
                  {ESTADO_LABELS[estado]}
                </span>
                {maquina.tomadaPor && (
                  <button
                    type="button"
                    onClick={liberarMaquina}
                    disabled={actionLoading}
                    className="text-sm rounded-lg border border-amber-300 px-3 py-1 hover:bg-amber-50 disabled:opacity-50"
                  >
                    Liberar máquina
                  </button>
                )}
                {estado !== EstadoMaquina.VENDIDA && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!editing) syncForm(maquina);
                      setEditing(!editing);
                    }}
                    className="text-sm rounded-lg border px-3 py-1 hover:bg-gray-50"
                  >
                    {editing ? 'Cancelar' : 'Editar'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={eliminarMaquina}
                  disabled={actionLoading}
                  className="text-sm rounded-lg border border-red-200 text-red-700 px-3 py-1 hover:bg-red-50 disabled:opacity-50"
                >
                  Eliminar
                </button>
              </div>
            </div>

            {editing ? (
              <form onSubmit={saveEdicion} className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t pt-4">
                <input
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  placeholder="Nombre interno"
                  className="rounded-lg border px-3 py-2"
                  required
                />
                <input
                  value={editTipo}
                  onChange={(e) => setEditTipo(e.target.value)}
                  placeholder="Tipo (opcional)"
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  value={editMarca}
                  onChange={(e) => setEditMarca(e.target.value)}
                  placeholder="Marca (opcional)"
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  value={editModelo}
                  onChange={(e) => setEditModelo(e.target.value)}
                  placeholder="Modelo (opcional)"
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  value={editContenedor}
                  onChange={(e) => setEditContenedor(e.target.value)}
                  placeholder="Contenedor (póliza)"
                  className="rounded-lg border px-3 py-2 md:col-span-2"
                />
                <input
                  type="number"
                  min={1950}
                  max={2100}
                  value={editAnio}
                  onChange={(e) => setEditAnio(e.target.value)}
                  placeholder="Año (opcional)"
                  className="rounded-lg border px-3 py-2"
                />
                <select
                  value={editProveedorId}
                  onChange={(e) => setEditProveedorId(e.target.value)}
                  className="rounded-lg border px-3 py-2 md:col-span-2"
                  required
                >
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
                <div className="md:col-span-2">
                  <label className="block text-xs text-[#6c757d] mb-1">Precio de compra</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={precioCompraUsd}
                      onChange={(e) => setPrecioCompraUsd(e.target.value)}
                      placeholder="Opcional"
                      className="w-full rounded-lg border px-3 py-2"
                    />
                    <select
                      value={monedaCompra}
                      onChange={(e) => setMonedaCompra(e.target.value as Moneda)}
                      className="rounded-lg border px-3 py-2"
                      aria-label="Moneda del precio de compra"
                    >
                      {MONEDA_OPCIONES.map((opcion) => (
                        <option key={opcion.value} value={opcion.value}>
                          {opcion.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-[#6c757d] mb-1">Precio de venta USD</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={precioVentaUsd}
                    onChange={(e) => setPrecioVentaUsd(e.target.value)}
                    placeholder="Opcional, puede ser estimado"
                    className="w-full rounded-lg border px-3 py-2"
                  />
                </div>
                <textarea
                  value={editDescripcion}
                  onChange={(e) => setEditDescripcion(e.target.value)}
                  placeholder="Descripción acordada / qué debería traer"
                  rows={3}
                  className="rounded-lg border px-3 py-2 md:col-span-2"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#f5c842] px-4 py-2 font-semibold text-sm w-fit"
                >
                  Guardar cambios
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <p className="break-words">
                  <span className="text-[#6c757d]">Contenedor:</span>{' '}
                  {maquina.contenedor?.trim() || 'Sin anotar'}
                </p>
                <p>
                  <span className="text-[#6c757d]">Proveedor:</span> {maquina.proveedor?.nombre}
                </p>
                <p>
                  <span className="text-[#6c757d]">Registrada por:</span> {maquina.creadoPor?.nombre}
                </p>
                <p>
                  <span className="text-[#6c757d]">Precio de compra:</span>{' '}
                  {formatoPrecioCompra(maquina.precioCompraUsd, maquina.monedaCompra)}
                </p>
                <p>
                  <span className="text-[#6c757d]">Precio de venta:</span>{' '}
                  {maquina.precioVentaUsd ? `$${maquina.precioVentaUsd} USD` : 'Pendiente'}
                </p>
                {acordada && (
                  <p className="md:col-span-2 whitespace-pre-wrap">
                    <span className="text-[#6c757d]">Descripción:</span> {acordada}
                  </p>
                )}
                {maquina.fechaDespacho && (
                  <p>
                    <span className="text-[#6c757d]">Despacho:</span>{' '}
                    {new Date(maquina.fechaDespacho).toLocaleDateString('es-BO')}
                  </p>
                )}
                {maquina.fechaLlegadaReal && (
                  <p>
                    <span className="text-[#6c757d]">Llegada:</span>{' '}
                    {new Date(maquina.fechaLlegadaReal).toLocaleDateString('es-BO')}
                  </p>
                )}
              </div>
            )}

            <PhotoGallery
              imagenes={maquina.imagenes ?? []}
              title="Fotos de la máquina"
              onDelete={eliminarFoto}
            />

            {estado !== EstadoMaquina.VENDIDA && (
              <ImagePicker
                label="Agregar fotos de la máquina"
                disabled={uploading}
                onUpload={(files) => uploadPhotos(EtapaImagen.EMBARQUE, files)}
                uploading={uploading}
              />
            )}

            {maquina.pedidoReserva && (
              <div className="rounded-lg bg-purple-50 border border-purple-200 p-3 text-sm">
                <p className="font-medium">Reservada para: {maquina.pedidoReserva.clienteNombre}</p>
                <p className="text-[#6c757d] mt-1">
                  Total ${maquina.pedidoReserva.totalUsd} — Anticipo ${maquina.pedidoReserva.anticipoUsd} — Saldo ${maquina.pedidoReserva.saldoUsd}
                </p>
              </div>
            )}

            {(estado === EstadoMaquina.COMPRADA_ITALIA || estado === EstadoMaquina.RESERVADA) && (
              <>
                <AudioNoteRecorder
                  maquinaId={maquina.id}
                  audioUrl={maquina.notaAudioUrl}
                  onUploaded={() => load(true)}
                />
                <form
                  onSubmit={handleTransito}
                  className="rounded-lg bg-amber-50 border border-amber-200 p-4 space-y-3"
                >
                  <p className="text-sm font-medium">Confirmar despacho → En tránsito</p>
                  <p className="text-sm text-[#6c757d]">
                    La fecha no es obligatoria. Si la máquina ya está en el taller, use los botones de abajo.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm mb-1">Fecha de salida / despacho</label>
                      <input
                        type="date"
                        value={fechaDespacho}
                        onChange={(e) => setFechaDespacho(e.target.value)}
                        className="w-full max-w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm mb-1">Llegada estimada (opcional)</label>
                      <input
                        type="date"
                        value={fechaLlegadaEst}
                        onChange={(e) => setFechaLlegadaEst(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-lg bg-[#1a1a1a] text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    {actionLoading ? 'Guardando...' : 'Confirmar despacho — pasar a En tránsito'}
                  </button>
                </form>
                <div className="rounded-lg border border-green-200 bg-green-50 p-4 space-y-3">
                  <p className="text-sm font-medium">Si la máquina ya está en el taller</p>
                  <p className="text-sm text-[#6c757d]">
                    Puede saltar el viaje. No se pide fecha de despacho ni de llegada.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => saltarA(EstadoMaquina.RECIBIDA)}
                      className="rounded-lg bg-cyan-700 text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                    >
                      Marcar recibida
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => saltarA(EstadoMaquina.EN_DIAGNOSTICO)}
                      className="rounded-lg bg-[#1a1a1a] text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                    >
                      Pasar a diagnóstico
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* CUADRO 2 — Estado + acción del paso actual */}
          <div className="rounded-xl bg-white border p-5 space-y-4">
            <EstadoPipeline estadoActual={estado} esReserva={esReserva} />

            {estado === EstadoMaquina.EN_MANTENIMIENTO && trabajosPendientesAprobacion.length > 0 && (
              <div
                className="rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3"
                role="alert"
              >
                <p className="font-bold text-amber-900">
                  {trabajosPendientesAprobacion.length} trabajo(s) listo(s) para aprobar
                </p>
              </div>
            )}

            {estadoPrevio && estado !== EstadoMaquina.VENDIDA && (
              <div className="rounded-lg border border-dashed border-gray-300 p-3 space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={volverAtras}
                    onChange={(e) => setVolverAtras(e.target.checked)}
                  />
                  Deseo volver al estado anterior ({ESTADO_LABELS[estadoPrevio]})
                </label>
                {volverAtras && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleVolverAtras}
                    className="rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-4 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    Confirmar retroceso a {ESTADO_LABELS[estadoPrevio]}
                  </button>
                )}
              </div>
            )}

            {estado === EstadoMaquina.EN_TRANSITO && (
              <div className="space-y-3 border-t pt-4">
                <p className="text-sm text-[#6c757d]">
                  La máquina va en camino. Cuando llegue al taller, marca como recibida.
                </p>
                {maquina.fechaDespacho && (
                  <p className="text-sm">
                    Despachada el {new Date(maquina.fechaDespacho).toLocaleDateString('es-BO')}
                  </p>
                )}
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
                  <div className="min-w-0 w-full sm:w-auto">
                    <label className="block text-sm mb-1">Fecha de llegada al taller (opcional)</label>
                    <input
                      type="date"
                      value={fechaRecibida}
                      onChange={(e) => setFechaRecibida(e.target.value)}
                      className="w-full max-w-full rounded-lg border px-3 py-2"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleConfirmarRecibida}
                    className="rounded-lg bg-cyan-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    {actionLoading ? '...' : 'Marcar recibida en taller'}
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => saltarA(EstadoMaquina.EN_DIAGNOSTICO)}
                    className="rounded-lg border border-[#1a1a1a] px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                  >
                    Pasar a diagnóstico
                  </button>
                </div>
              </div>
            )}

            {estado === EstadoMaquina.RECIBIDA && (
              <>
              <form onSubmit={handleRecepcion} className="space-y-4 border-t pt-4">
                <p className="text-sm font-medium">Verificar cómo llegó la máquina (descargo del contenedor)</p>
                <textarea
                  value={recepcionDesc}
                  onChange={(e) => setRecepcionDesc(e.target.value)}
                  rows={3}
                  placeholder="Ej: Llegó con plato, sin garras. Bomba dañada..."
                  className="w-full rounded-lg border px-3 py-2"
                  required
                />
                <ImagePicker
                  label="Fotos de llegada (máx. 10)"
                  files={fotosLlegada}
                  onChange={setFotosLlegada}
                  disabled={actionLoading}
                />
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-[#1a1a1a] text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {actionLoading ? 'Guardando...' : 'Confirmar recepción → Diagnóstico'}
                </button>
              </form>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => saltarA(EstadoMaquina.EN_DIAGNOSTICO)}
                className="rounded-lg border border-[#1a1a1a] px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
              >
                Pasar a diagnóstico sin el descargo
              </button>
              <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
                <p className="text-sm font-medium">
                  Si se vende así como llegó, sin diagnóstico ni mantenimiento
                </p>
                <textarea
                  value={motivoDirecto}
                  onChange={(e) => setMotivoDirecto(e.target.value)}
                  rows={2}
                  placeholder="Ej: Se vende así como llegó"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={actionLoading || motivoDirecto.trim().length < 3}
                  onClick={pasarDirectoAVenta}
                  className="rounded-lg bg-[#f5c842] px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  Pasar directo a lista para venta
                </button>
              </div>
              </>
            )}

            {estado === EstadoMaquina.EN_DIAGNOSTICO && (
              <DiagnosticoPanel
                maquinaId={params.id}
                empleados={empleados}
                asignaciones={asignacionesDiagnostico}
                notaGeneral={notaDiagnostico}
                onUpdated={load}
                onListaParaVenta={notifyListaParaVenta}
                maquinaNombre={maquinaNombreConMarca(maquina)}
              />
            )}

            {(estado === EstadoMaquina.EN_MANTENIMIENTO ||
              (estado === EstadoMaquina.VENDIDA && intervencionesMantenimiento.length > 0)) && (
              <MantenimientoPanel
                yaVendida={estado === EstadoMaquina.VENDIDA}
                trabajos={intervencionesMantenimiento}
                imagenes={maquina.imagenes ?? []}
                onListaParaVenta={pasarListaParaVenta}
                onOmitirMantenimiento={omitirMantenimiento}
                actionLoading={actionLoading}
                todosTrabajosAprobados={todosTrabajosAprobados}
                onAprobar={aprobarIntervencion}
                onRechazar={rechazarIntervencion}
              />
            )}

            {estado === EstadoMaquina.LISTA_PARA_VENTA && (
              <PreciosListaVentaPanel
                precioCompraUsd={maquina.precioCompraUsd}
                monedaCompra={maquina.monedaCompra}
                precioVentaUsd={maquina.precioVentaUsd}
                maquinaNombre={maquinaNombreConMarca(maquina)}
                onSave={savePrecio}
              />
            )}
          </div>

          <div className="rounded-xl bg-white border p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-lg">Historial</h3>
              <button
                type="button"
                onClick={() => setVerHistorial((v) => !v)}
                className="text-sm font-semibold underline"
              >
                {verHistorial ? 'Ocultar' : 'Ver detalles'}
              </button>
            </div>
            {!verHistorial && (
              <p className="text-sm text-[#6c757d]">
                {(maquina.historialEstados?.length ?? 0)} cambio(s) de estado ·{' '}
                {(maquina.intervenciones?.length ?? 0)} registro(s) de trabajo
              </p>
            )}

            {verHistorial && maquina.historialEstados && maquina.historialEstados.length > 0 && (
              <div>
                <p className="text-sm font-medium text-[#6c757d] mb-3">Cambios de estado</p>
                <div className="space-y-2">
                  {maquina.historialEstados.map((h) => (
                    <div key={h.id} className="text-sm border-l-4 border-gray-300 pl-3">
                      <p className="font-medium">
                        {h.anterior ? `${ESTADO_LABELS[h.anterior]} → ` : ''}
                        {ESTADO_LABELS[h.estado]}
                      </p>
                      <p className="text-[#6c757d] text-xs">
                        {new Date(h.createdAt).toLocaleString('es-BO')} — {h.creadoPor.nombre}
                        {h.motivo ? ` — ${h.motivo}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {verHistorial && maquina.intervenciones && maquina.intervenciones.length > 0 && (
              <div>
                <p className="text-sm font-medium text-[#6c757d] mb-3">Auditoría de trabajos</p>
                <div className="space-y-3">
                  {maquina.intervenciones.map((i) => (
                    <details key={i.id} className="border-l-4 border-[#f5c842] pl-4 py-1 text-sm">
                      <summary className="cursor-pointer font-medium">
                        {i.responsableNombre ?? i.responsable?.nombreCompleto ?? '—'}
                        {i.estadoIntervencion ? ` — ${(i.estadoIntervencion as string).replace(/_/g, ' ')}` : ''}
                        {' · '}
                        {new Date(i.createdAt).toLocaleDateString('es-BO')}
                        {' · '}
                        {AREA_LABELS[i.area]}
                      </summary>
                      <p className="mt-1">{i.descripcion}</p>
                      {(i.fechaAsignacion || i.fechaInicio || i.fechaFinalizacion) && (
                        <p className="text-xs text-[#6c757d] mt-1">
                          {i.fechaAsignacion && <>Asignado: {formatDateTime(i.fechaAsignacion)}</>}
                          {i.fechaInicio && <> · Inicio: {formatFecha(i.fechaInicio)}</>}
                          {i.fechaFinEstimada && <> · Fin estimado: {formatFecha(i.fechaFinEstimada)}</>}
                          {i.fechaFinalizacion && (
                            <> · Fin: {formatFecha(i.fechaFinalizacion)}</>
                          )}
                        </p>
                      )}
                      {i.precioMantenimientoEstimado && (
                        <p className="text-xs mt-1">
                          Precio indicado por el trabajador: Bs {i.precioMantenimientoEstimado}
                        </p>
                      )}
                      {i.precioMantenimientoAcordado && (
                        <p className="text-xs mt-1">
                          Precio acordado: Bs {i.precioMantenimientoAcordado}
                        </p>
                      )}
                      {!!i.marcasCalendario?.length && (
                        <div className="mt-1 space-y-1">
                          {i.marcasCalendario.map((marca) => (
                            <p key={marca.id} className="text-xs text-[#6c757d]">
                              {formatFecha(marca.fecha)} · {marca.tipo === 'PAUSA' ? 'Pausa' : 'Retoma'}: {marca.motivo}
                            </p>
                          ))}
                        </div>
                      )}
                      {i.detalleTrabajo && (
                        <p className="mt-1 bg-gray-50 p-2 rounded text-xs">{i.detalleTrabajo}</p>
                      )}
                      <AvancesList avances={i.avances} />
                    </details>
                  ))}
                </div>
              </div>
            )}

            {verHistorial && !maquina.historialEstados?.length && !maquina.intervenciones?.length && (
              <p className="text-sm text-[#6c757d]">Sin registros aún.</p>
            )}
          </div>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
