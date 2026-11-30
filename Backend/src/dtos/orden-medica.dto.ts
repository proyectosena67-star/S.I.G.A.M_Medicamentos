import { z } from "zod";
import { ESTADOS_ORDEN } from "../config/constantes";
import { idPositivo, texto } from "./comun.dto";

export const esquemaItemOrden = z.object({
  id_medicamento: idPositivo,
  id_via: idPositivo,
  id_presentacion: idPositivo,
  dosis_cantidad: z.number().positive("La dosis debe ser mayor a 0"),
  dosis_unidad: z.string().min(1, "La unidad de dosis es obligatoria"),
  frecuencia_horas: z.number().int().min(1, "Mínimo 1 hora").max(168, "Máximo 168 horas"),
  total_aplicaciones: z.number().int().min(1, "Mínimo 1 aplicación").max(500, "Máximo 500 aplicaciones"),
  observaciones: texto(1, 500).optional(),
});

export interface ItemOrdenDto {
  id_medicamento: number;
  id_via: number;
  id_presentacion: number;
  dosis_cantidad: number;
  dosis_unidad: string;
  frecuencia_horas: number;
  total_aplicaciones: number;
  observaciones?: string;
  fecha_inicio_primera_aplicacion?: string; // <-- Nuevo campo opcional
} 

export const esquemaCrearOrden = z.object({
  id_paciente: idPositivo,
  detalles: texto(1, 500).optional(),
  medicamentos: z.array(esquemaItemOrden).min(1, "La orden debe tener al menos un medicamento").max(20),
});

export interface CrearOrdenDto {
  id_paciente: number;
  detalles?: string;
  medicamentos: ItemOrdenDto[];
}

export const esquemaCambiarEstadoOrden = z.object({
  estado: z.enum(ESTADOS_ORDEN, { errorMap: () => ({ message: `Estado inválido. Usa: ${ESTADOS_ORDEN.join(", ")}` }) }),
});
export type CambiarEstadoOrdenDto = z.infer<typeof esquemaCambiarEstadoOrden>;

export const esquemaFiltrosOrden = z.object({
  id_paciente: idPositivo.optional(),
  estado: z.enum(ESTADOS_ORDEN).optional(),
});
export type FiltrosOrdenDto = z.infer<typeof esquemaFiltrosOrden>;