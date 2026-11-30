import { CrearOrdenDto, FiltrosOrdenDto, ItemOrdenDto } from "../dtos/orden-medica.dto";
import { ejecutarTransaccion } from "../data/base-datos";
import { ErrorNoEncontrado, ErrorSolicitudInvalida } from "../errors/errores-http";
import { medicamentoRepository } from "../repositories/medicamento.repository";
import { pacienteRepository } from "../repositories/paciente.repository";
import { viaAdministracionRepository } from "../repositories/via-administracion.repository";
import { presentacionRepository } from "../repositories/presentacion.repository";
import { ordenMedicaRepository } from "../repositories/orden-medica.repository";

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
  async listar(filtros: FiltrosOrdenDto) {
    return await ordenMedicaRepository.listarConFiltros(filtros);
  },

  async obtener(id: number) {
    const orden = await ordenMedicaRepository.buscarConNombres(id);
    if (!orden) throw new ErrorNoEncontrado("Orden médica no encontrada");
    return orden;
  },

  async cambiarEstado(id: number, estado: string) {
    const ordenActualizada = await ordenMedicaRepository.actualizar(id, { estado });
    if (!ordenActualizada) throw new ErrorNoEncontrado("No se pudo actualizar el estado de la orden");
    return ordenActualizada;
  },

  async crear(idUsuario: number, datos: CrearOrdenDto) {
    // 1. Validaciones previas de negocio
    const paciente = await pacienteRepository.buscarPorId(datos.id_paciente);
    if (!paciente) throw new ErrorNoEncontrado("El paciente especificado no existe");

    if (!datos.medicamentos || datos.medicamentos.length === 0) {
      throw new ErrorSolicitudInvalida("La orden médica debe incluir al menos un medicamento");
    }

    let posicion = 1;
    for (const item of datos.medicamentos) {
      await validarItem(item, posicion);
      posicion++;
    }

    // 2. Ejecutar mediante transacción segura en base de datos
    return await ejecutarTransaccion(async (client) => {
      // A. Crear la orden médica principal
      const queryOrden = `
        INSERT INTO orden_medica (id_usuario, id_paciente, detalles, estado)
        VALUES ($1, $2, $3, 'activa')
        RETURNING id_orden, fecha_creacion;
      `;
      const resOrden = await client.query(queryOrden, [
        idUsuario,
        datos.id_paciente,
        datos.detalles || null,
      ]);
      const idOrden = resOrden.rows[0].id_orden;

      // B. Iterar e insertar cada medicamento en detalle_orden y generar las aplicaciones pendientes de programación
      for (const item of datos.medicamentos) {
        const queryDetalle = `
          INSERT INTO detalle_orden (
            id_orden, id_medicamento, id_via, id_presentacion,
            dosis_cantidad, dosis_unidad, frecuencia_horas, 
            total_aplicaciones, observaciones
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING id_detalle_orden;
        `;
        const resDetalle = await client.query(queryDetalle, [
          idOrden,
          item.id_medicamento,
          item.id_via,
          item.id_presentacion,
          item.dosis_cantidad,
          item.dosis_unidad,
          item.frecuencia_horas,
          item.total_aplicaciones,
          item.observaciones || null,
        ]);
        const idDetalleOrden = resDetalle.rows[0].id_detalle_orden;

        // C. Generar las aplicaciones con fecha nula en espera de que la Enfermera Jefe las programe
        for (let i = 0; i < item.total_aplicaciones; i++) {
          const queryAplicacion = `
            INSERT INTO aplicacion (id_detalle_orden, fecha_hora_programada, estado)
            VALUES ($1, NULL, 'pendiente');
          `;
          await client.query(queryAplicacion, [idDetalleOrden]);
        }
      }

      return { 
        id_orden: idOrden, 
        mensaje: "Orden médica creada con éxito. Las aplicaciones están listas para ser programadas por enfermería." 
      };
    });
  },

  async actualizarTurnoOEnfermeroAsignado(idOrden: number, nuevoIdEnfermero: number, rolUsuario: string) {
    if (rolUsuario !== "Enfermero Jefe" && rolUsuario !== "Administrador") {
      throw new ErrorSolicitudInvalida("Acceso denegado: Solo la Enfermera Jefe puede modificar turnos o reasignar enfermeros.");
    }

    return await ejecutarTransaccion(async (client) => {
      const query = `UPDATE orden_medica SET id_enfermero_asignado = $1 WHERE id_orden = $2`;
      await client.query(query, [nuevoIdEnfermero, idOrden]);
      return { mensaje: "Asignación de turno y enfermero actualizada correctamente." };
    });    
  }
};