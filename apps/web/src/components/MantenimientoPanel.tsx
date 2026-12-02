'use client';

import { useState } from 'react';
import { EstadoIntervencion, ImagenMaquinaDto, IntervencionDto } from '@retimax/shared-types';
import { AvancesList } from '@/components/AvancesList';
import { formatDateTime } from '@/lib/dates';
import { esPendienteAprobacion, esTrabajoEnCurso } from '@/lib/intervencion-status';
import { AREA_LABELS } from '@/lib/labels';

type Props = {
  trabajos: IntervencionDto[];
  imagenes: ImagenMaquinaDto[];
  onListaParaVenta: () => void;
  onOmitirMantenimiento: (motivo: string) => void;
  actionLoading: boolean;
  todosTrabajosAprobados: boolean;
  yaVendida?: boolean;
  onAprobar: (id: string, precioAcordado: string) => void;
  onRechazar: (id: string) => void;
};

function fotosDeTrabajo(imagenes: ImagenMaquinaDto[], intervencionId: string) {
  return imagenes.filter((img) => img.intervencionId === intervencionId);
}

function TrabajoCard({
  i,
  imagenes,
  onAprobar,
  onRechazar,
  modo,
}: {
  i: IntervencionDto;
  imagenes: ImagenMaquinaDto[];
  onAprobar: (id: string, precioAcordado: string) => void;
  onRechazar: (id: string) => void;
  modo: 'pendiente' | 'curso' | 'aprobado';
}) {
  const fotos = fotosDeTrabajo(imagenes, i.id);
  const [abierto, setAbierto] = useState(modo === 'pendiente');
  const [precioAcordado, setPrecioAcordado] = useState(
    i.precioMantenimientoAcordado ?? i.precioMantenimientoEstimado ?? '',
  );

  return (
    <div className="rounded-lg border p-3 text-sm">
      <p className="font-medium">
        {AREA_LABELS[i.area]} — {i.responsableNombre ?? i.responsable?.nombreCompleto}
      </p>
      <p className="text-[#6c757d] mt-1 text-xs">
        Indicó Bs {i.precioMantenimientoEstimado || '—'}
        {i.precioMantenimientoAcordado ? ` · Acordado Bs ${i.precioMantenimientoAcordado}` : ''}
      </p>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="mt-2 text-xs font-semibold underline"
      >
        {abierto ? 'Ocultar detalle' : 'Ver detalle'}
      </button>

      {abierto && (
        <div className="mt-2 space-y-2">
          <p className="text-xs text-[#6c757d]">Orden: {i.descripcion}</p>
          <AvancesList avances={i.avances} />
          {fotos.length > 0 && (
            <div>
              <p className="text-xs font-medium mb-1">Fotos del trabajo</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {fotos.map((f) => (
                  <a key={f.id} href={f.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={f.thumbnailUrl || f.url}
                      alt=""
                      className="h-16 w-full object-cover rounded border"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
          {i.detalleTrabajo && (
            <p className="bg-gray-50 p-2 rounded text-sm">
              <span className="font-medium">
                {modo === 'curso' ? 'Trabajo realizado:' : 'Cómo entregó la máquina:'}
              </span>{' '}
              {i.detalleTrabajo}
            </p>
          )}
          {i.observaciones && (
            <p className="text-[#6c757d] text-xs">Observaciones del técnico: {i.observaciones}</p>
          )}
          <div className="text-xs text-[#6c757d] grid grid-cols-1 sm:grid-cols-2 gap-1">
            <p>Estado: {(i.estadoIntervencion ?? 'ASIGNADO').replace(/_/g, ' ')}</p>
            <p>Asignado: {formatDateTime(i.fechaAsignacion ?? i.createdAt)}</p>
            {i.fechaInicio && <p>Inicio: {formatDateTime(i.fechaInicio)}</p>}
            {i.fechaFinalizacion && <p>Finalizado: {formatDateTime(i.fechaFinalizacion)}</p>}
            {i.fechaAprobacion && <p>Aprobado: {formatDateTime(i.fechaAprobacion)}</p>}
          </div>
        </div>
      )}

      {modo === 'pendiente' && (
        <div className="flex flex-wrap gap-2 mt-3 items-end">
          <label className="text-xs text-[#6c757d]">
            Precio acordado (Bs)
            <input
              value={precioAcordado}
              onChange={(e) => setPrecioAcordado(e.target.value)}
              className="mt-1 block w-28 rounded-lg border px-2 py-2 text-sm text-[#1a1a1a]"
              inputMode="decimal"
            />
          </label>
          <button
            type="button"
            onClick={() => onAprobar(i.id, precioAcordado.trim())}
            className="text-sm bg-green-700 text-white px-4 py-2 rounded-lg font-semibold"
          >
            Validar trabajo
          </button>
          <button
            type="button"
            onClick={() => onRechazar(i.id)}
            className="text-sm bg-red-600 text-white px-4 py-2 rounded-lg font-semibold"
          >
            Rechazar
          </button>
        </div>
      )}

      {modo === 'curso' && esPendienteAprobacion(i) && (
        <div className="flex flex-wrap gap-2 mt-3">
          <p className="w-full text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
            Trabajo enviado. Esperando aprobación del administrador.
          </p>
          <label className="text-xs text-[#6c757d]">
            Precio acordado (Bs)
            <input
              value={precioAcordado}
              onChange={(e) => setPrecioAcordado(e.target.value)}
              className="mt-1 block w-28 rounded-lg border px-2 py-2 text-sm text-[#1a1a1a]"
              inputMode="decimal"
            />
          </label>
          <button
            type="button"
            onClick={() => onAprobar(i.id, precioAcordado.trim())}
            className="text-sm bg-green-700 text-white px-4 py-2 rounded-lg font-semibold"
          >
            Validar trabajo
          </button>
          <button
            type="button"
            onClick={() => onRechazar(i.id)}
            className="text-sm bg-red-600 text-white px-4 py-2 rounded-lg font-semibold"
          >
            Rechazar
          </button>
        </div>
      )}

      {modo === 'aprobado' && (
        <p className="text-xs text-green-700 mt-2 font-medium">Trabajo aprobado y registrado.</p>
      )}
    </div>
  );
}

export function MantenimientoPanel({
  trabajos,
  imagenes,
  onListaParaVenta,
  onOmitirMantenimiento,
  actionLoading,
  todosTrabajosAprobados,
  yaVendida = false,
  onAprobar,
  onRechazar,
}: Props) {
  const [noRequiere, setNoRequiere] = useState(false);
  const [motivo, setMotivo] = useState('');
  const pendientes = trabajos.filter((i) => esPendienteAprobacion(i));
  const aprobados = trabajos.filter((i) => i.estadoIntervencion === EstadoIntervencion.APROBADO);
  const enCurso = trabajos.filter((i) => esTrabajoEnCurso(i));

  return (
    <div className="space-y-4 border-t pt-4">
      <p className="text-sm text-[#6c757d]">
        Cada trabajador envía su propia revisión, con sus avances del día. Apruebe el trabajo de cada uno.
      </p>

      {pendientes.length > 0 && (
        <div
          className="rounded-lg border-2 border-amber-400 bg-amber-50 p-4 space-y-1"
          role="alert"
        >
          <p className="text-base font-bold text-amber-900">
            Aprobación pendiente ({pendientes.length})
          </p>
          <p className="text-sm text-amber-900">Abra el detalle y confirme el precio en bolivianos.</p>
        </div>
      )}

      {!yaVendida && trabajos.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
            No hay trabajos asignados por área. Puede continuar a lista para venta si no aplica
            mantenimiento.
          </p>
          <button
            type="button"
            disabled={actionLoading}
            onClick={onListaParaVenta}
            className="rounded-lg bg-green-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Continuar → Lista para venta
          </button>
        </div>
      ) : (
        <>
          {pendientes.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">Pendientes de aprobación</p>
              {pendientes.map((i) => (
                <TrabajoCard
                  key={i.id}
                  i={i}
                  imagenes={imagenes}
                  onAprobar={onAprobar}
                  onRechazar={onRechazar}
                  modo="pendiente"
                />
              ))}
            </div>
          )}

          {enCurso.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">En curso</p>
              {enCurso.map((i) => (
                <TrabajoCard
                  key={i.id}
                  i={i}
                  imagenes={imagenes}
                  onAprobar={onAprobar}
                  onRechazar={onRechazar}
                  modo="curso"
                />
              ))}
            </div>
          )}

          {aprobados.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">Trabajos aprobados</p>
              {aprobados.map((i) => (
                <TrabajoCard
                  key={i.id}
                  i={i}
                  imagenes={imagenes}
                  onAprobar={onAprobar}
                  onRechazar={onRechazar}
                  modo="aprobado"
                />
              ))}
            </div>
          )}
        </>
      )}

      {!yaVendida && todosTrabajosAprobados && trabajos.length > 0 && (
        <button
          type="button"
          disabled={actionLoading}
          onClick={onListaParaVenta}
          className="rounded-lg bg-green-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Trabajo terminado → Lista para venta
        </button>
      )}

      {!yaVendida && (
      <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={noRequiere}
            onChange={(e) => setNoRequiere(e.target.checked)}
          />
          No requiere mantenimiento
        </label>
        {noRequiere && (
          <>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={2}
              placeholder="Describa por qué pasa directo a la venta"
              className="w-full rounded-lg border px-3 py-2 text-sm bg-white"
            />
            <p className="text-xs text-[#6c757d]">
              Los trabajos que sigan abiertos se cancelan y la máquina pasa a lista para venta.
            </p>
            <button
              type="button"
              disabled={actionLoading || !motivo.trim()}
              onClick={() => onOmitirMantenimiento(motivo.trim())}
              className="rounded-lg bg-[#f5c842] px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Pasar directo a la venta
            </button>
          </>
        )}
      </div>
      )}
    </div>
  );
}
