import { pool, ejecutarTransaccion } from "../data/base-datos";
import { ErrorSolicitudInvalida } from "../errors/errores-http";

const MS_POR_HORA = 60 * 60 * 1000;

export const programacionService = {
  /**
   * El enfermero jefe establece la fecha/hora de inicio y el sistema genera automáticamente 
   * las aplicaciones y asigna al enfermero con menor carga según los turnos.
   */
  async programarDetalleOrden(idDetalleOrden: number, fechaInicioStr: string) {
    const fechaInicio = new Date(fechaInicioStr);
    if (isNaN(fechaInicio.getTime())) {
      throw new ErrorSolicitudInvalida("La fecha y hora de inicio no son válidas.");
    }

    return await ejecutarTransaccion(async (cx) => {
      // 1. Obtener el detalle de la orden
      const resDetalle = await cx.query(
        "SELECT * FROM detalle_orden WHERE id_detalle_orden = $1",
        [idDetalleOrden]
      );
      const detalle = resDetalle.rows[0];
      if (!detalle) throw new ErrorSolicitudInvalida("El detalle de la orden médica no existe.");

      // 2. Actualizar la fecha de inicio en el detalle
      await cx.query(
        "UPDATE detalle_orden SET fecha_inicio = $1 WHERE id_detalle_orden = $2",
        [fechaInicio, idDetalleOrden]
      );

      // 3. Generar las aplicaciones automáticamente según frecuencia y total
      const frecuencia = detalle.frecuencia_horas;
      const totalAplicaciones = detalle.total_aplicaciones;

      for (let n = 0; n < totalAplicaciones; n++) {
        const fechaHoraProgramada = new Date(fechaInicio.getTime() + n * frecuencia * MS_POR_HORA);

        // Crear la aplicación
        const resApp = await cx.query(
          `INSERT INTO aplicacion (id_detalle_orden, fecha_hora_programada, estado)
           VALUES ($1, $2, 'pendiente') RETURNING id_aplicacion;`,
          [idDetalleOrden, fechaHoraProgramada]
        );
        const idAplicacion = resApp.rows[0].id_aplicacion;

        // 4. Algoritmo de Asignación Automática de Enfermero por Turnos y Carga de Trabajo
        // Buscamos un enfermero con turno que cubra la fecha y hora programada
        const horaProgramadaStr = fechaHoraProgramada.toTimeString().split(' ')[0];
        const fechaProgDate = fechaHoraProgramada.toISOString().split('T')[0];

        const resTurnos = await cx.query(
          `SELECT t.id_turno, t.id_enfermero,
            (SELECT COUNT(*) FROM asignacion_aplicacion aa JOIN aplicacion a ON aa.id_aplicacion = a.id_aplicacion 
             WHERE aa.id_enfermero = t.id_enfermero AND a.estado = 'pendiente') as carga_trabajo
           FROM turno_enfermeria t
           WHERE t.fecha = $1 
             AND t.hora_inicio <= $2 
             AND t.hora_fin >= $2 
             AND t.estado = 'Programado'
           ORDER BY carga_trabajo ASC
           LIMIT 1;`,
          [fechaProgDate, horaProgramadaStr]
        );

        if (resTurnos.rows.length > 0) {
          const turnoAsignado = resTurnos.rows[0];
          // Registrar la asignación en la nueva tabla
          await cx.query(
            `INSERT INTO asignacion_aplicacion (id_aplicacion, id_enfermero, id_turno, estado)
             VALUES ($1, $2, $3, 'Asignada');`,
            [idAplicacion, turnoAsignado.id_enfermero, turnoAsignado.id_turno]
          );
        }
        // Si no hay turnos disponibles para esa hora exacta, la aplicación queda sin asignar para revisión del Enfermero Jefe.
      }

      return { mensaje: "Detalle programado y aplicaciones generadas con éxito." };
    });
  }
};