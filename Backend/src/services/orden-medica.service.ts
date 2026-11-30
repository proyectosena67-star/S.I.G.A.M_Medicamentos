import { CrearOrdenDto, FiltrosOrdenDto, ItemOrdenDto } from "../dtos/orden-medica.dto";
import { EstadoOrden } from "../config/constantes";
import { ejecutarTransaccion } from "../data/base-datos";
import { ErrorConflicto, ErrorNoEncontrado, ErrorSolicitudInvalida } from "../errors/errores-http";
import { detalleOrdenRepository } from "../repositories/detalle-orden.repository";
import { medicamentoRepository } from "../repositories/medicamento.repository";
import { ordenMedicaRepository } from "../repositories/orden-medica.repository";
import { pacienteRepository } from "../repositories/paciente.repository";
import { viaAdministracionRepository } from "../repositories/via-administracion.repository";
import { presentacionRepository } from "../repositories/presentacion.repository";

async function validarItem(item: ItemOrdenDto, posicion: number): Promise<void> {
  const etiqueta = `Medicamento #${posicion}`;
  
  const medicamento = await medicamentoRepository.buscarPorId(item.id_medicamento);
  if (!medicamento) throw new ErrorSolicitudInvalida(`${etiqueta}: el medicamento no existe`);
  if (!medicamento.estado) throw new ErrorSolicitudInvalida(`${etiqueta}: el medicamento está inactivo`);

  const via = await viaAdministracionRepository.buscarPorId(item.id_via);
  if (!via) throw new ErrorSolicitudInvalida(`${etiqueta}: la vía de administración no existe`);
  if (!via.estado) throw new ErrorSolicitudInvalida(`${etiqueta}: la vía de administración está inactiva`);

  const presentacion = await presentacionRepository.buscarPorId(item.id_presentacion);
  if (!presentacion) throw new ErrorSolicitudInvalida(`${etiqueta}: la presentación no existe`);

  if (!item.dosis_cantidad || item.dosis_cantidad <= 0) {
    throw new ErrorSolicitudInvalida(`${etiqueta}: la cantidad de dosis debe ser mayor a 0`);
  }
  if (!item.dosis_unidad) {
    throw new ErrorSolicitudInvalida(`${etiqueta}: la unidad de la dosis es obligatoria`);
  }
}

export const ordenMedicaService = {
  listar(filtros: FiltrosOrdenDto) {
    return ordenMedicaRepository.listarConFiltros(filtros);
  },

  async obtener(id: number) {
    const orden = await ordenMedicaRepository.buscarConNombres(id);
    if (!orden) throw new ErrorNoEncontrado("Orden médica no encontrada");
    const medicamentos = await detalleOrdenRepository.listarPorOrden(id);
    return { ...orden, medicamentos };
  },

  /**
   * Crea la orden médica y sus múltiples detalles con dosis prescrita,
   * sin fijar fecha de inicio (queda pendiente para programación del Enfermero Jefe).
   */
  async crear(idMedico: number, datos: CrearOrdenDto) {
    const paciente = await pacienteRepository.buscarPorId(datos.id_paciente);
    if (!paciente) throw new ErrorSolicitudInvalida("El paciente indicado no existe");
    if (!paciente.estado) throw new ErrorSolicitudInvalida("El paciente está inactivo");

    if (!datos.medicamentos || datos.medicamentos.length === 0) {
      throw new ErrorSolicitudInvalida("La orden debe contener al menos un medicamento prescrito");
    }

    for (const [indice, item] of datos.medicamentos.entries()) {
      await validarItem(item, indice + 1);
    }
    

    const idOrden = await ejecutarTransaccion(async (cx) => {
      // 1. Crear la orden médica principal
      const orden = await ordenMedicaRepository.crear(
        { 
          id_usuario: idMedico, 
          id_paciente: datos.id_paciente, 
          detalles: datos.detalles, 
          estado: "activa" 
        },
        cx
      );

      // 2. Iterar e insertar cada medicamento en detalle_orden con su respectiva dosis
      for (const item of datos.medicamentos) {
        await detalleOrdenRepository.crear(
          {
            id_orden: orden.id_orden,
            id_medicamento: item.id_medicamento,
            id_via: item.id_via,
            id_presentacion: item.id_presentacion,
            dosis_cantidad: item.dosis_cantidad,
            dosis_unidad: item.dosis_unidad,
            frecuencia_horas: item.frecuencia_horas,
            total_aplicaciones: item.total_aplicaciones,
            observaciones: item.observaciones,
            fecha_inicio: null, // Se asigna posteriormente por el Enfermero Jefe
          },
          cx
        );
      }
      return orden.id_orden;
    });

    return this.obtener(idOrden);
  },

  async cambiarEstado(id: number, estado: EstadoOrden) {
    const orden = await ordenMedicaRepository.buscarPorId(id);
    if (!orden) throw new ErrorNoEncontrado("Orden médica no encontrada");
    if (orden.estado !== "activa") {
      throw new ErrorConflicto(`La orden ya está ${orden.estado.toLowerCase()} y no se puede modificar`);
    }
    if (estado === "activa") throw new ErrorSolicitudInvalida("La orden ya está activa");

    await ejecutarTransaccion(async (cx) => {
      await ordenMedicaRepository.actualizar(id, { estado }, cx);
    });
    return this.obtener(id);
  },
};