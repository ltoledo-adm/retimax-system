import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { AreaIntervencion, EstadoMaquina, EtapaImagen, TipoIntervencion } from '@prisma/client';

export class CreateMaquinaDto {
  @IsString()
  @MinLength(1)
  nombre!: string;

  @IsOptional()
  @IsString()
  tipo?: string;

  @IsOptional()
  @IsString()
  marca?: string;

  @IsOptional()
  @IsString()
  modelo?: string;

  @IsOptional()
  @IsString()
  contenedor?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1950)
  @Max(2100)
  anio?: number;

  @IsUUID()
  proveedorId!: string;

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  precioCompraUsd?: string | null;

  @IsOptional()
  @IsIn(['USD', 'EUR', 'BOB'])
  monedaCompra?: 'USD' | 'EUR' | 'BOB';

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  precioVentaUsd?: string | null;

  @IsOptional()
  @IsString()
  descripcionLlegada?: string;

  @IsOptional()
  @IsString()
  descripcionAcordada?: string;

  @IsOptional()
  @IsDateString()
  fechaCompra?: string;

  @IsOptional()
  @IsDateString()
  fechaLlegadaEstimada?: string;
}

export class UpdateMaquinaDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  nombre?: string;

  @IsOptional()
  @IsString()
  tipo?: string;

  @IsOptional()
  @IsString()
  marca?: string;

  @IsOptional()
  @IsString()
  modelo?: string;

  @IsOptional()
  @IsString()
  contenedor?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1950)
  @Max(2100)
  anio?: number;

  @IsOptional()
  @IsUUID()
  proveedorId?: string;

  @IsOptional()
  @IsString()
  descripcionLlegada?: string;

  @IsOptional()
  @IsDateString()
  fechaLlegadaReal?: string;

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  precioCompraUsd?: string | null;

  @IsOptional()
  @IsIn(['USD', 'EUR', 'BOB'])
  monedaCompra?: 'USD' | 'EUR' | 'BOB';

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  precioVentaUsd?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,4})?$/)
  tipoCambioUsado?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  precioVentaBob?: string;
}

export class UpdateMaquinaEstadoDto {
  @IsEnum(EstadoMaquina)
  estado!: EstadoMaquina;

  @IsOptional()
  @IsString()
  motivo?: string;
}

export class UploadImagenDto {
  @IsEnum(EtapaImagen)
  etapa!: EtapaImagen;

  @IsOptional()
  @IsUUID()
  intervencionId?: string;
}

export class RegistrarTransitoDto {
  @IsOptional()
  @IsDateString()
  fechaDespacho?: string;

  @IsOptional()
  @IsDateString()
  fechaLlegadaEstimada?: string;
}

export class RegistrarRecepcionDto {
  @IsString()
  @MinLength(1)
  descripcionLlegada!: string;

  @IsOptional()
  @IsDateString()
  fechaLlegadaReal?: string;
}

export class AsignacionDiagnosticoDto {
  @IsEnum(AreaIntervencion)
  area!: AreaIntervencion;

  @IsString()
  @MinLength(1)
  descripcion!: string;

  @IsUUID()
  responsableId!: string;
}

export class UpdateAsignacionDiagnosticoDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  descripcion?: string;

  @IsOptional()
  @IsUUID()
  responsableId?: string;

  /** Texto que se agrega al detalle, sin reemplazar la observación original */
  @IsOptional()
  @IsString()
  @MinLength(1)
  detalleAdicional?: string;
}

export class SaltarEstadoDto {
  @IsIn([EstadoMaquina.EN_TRANSITO, EstadoMaquina.RECIBIDA, EstadoMaquina.EN_DIAGNOSTICO])
  estado!: EstadoMaquina;
}

export class OmitirMantenimientoDto {
  @IsString()
  @MinLength(3)
  motivo!: string;
}

export class FinalizarDiagnosticoDto {
  @IsOptional()
  @IsBoolean()
  requiereMantenimiento?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(1)
  motivoSinMantenimiento?: string;

  /** Pasar a mantenimiento aunque no haya asignaciones por área */
  @IsOptional()
  @IsBoolean()
  pasarAMantenimiento?: boolean;
}

export class NotaDiagnosticoDto {
  @IsString()
  @MinLength(1)
  descripcion!: string;
}

/** @deprecated usar asignaciones incrementales + finalizar */
export class CompletarDiagnosticoDto extends FinalizarDiagnosticoDto {}

export class CreateIntervencionDto {
  @IsEnum(TipoIntervencion)
  tipo!: TipoIntervencion;

  @IsEnum(AreaIntervencion)
  area!: AreaIntervencion;

  @IsString()
  @MinLength(1)
  descripcion!: string;

  @IsUUID()
  responsableId!: string;
}
