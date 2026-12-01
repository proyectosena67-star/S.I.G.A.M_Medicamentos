import { ejecutarTransaccion, pool } from "../data/base-datos";
import { ErrorNoEncontrado, ErrorSolicitudInvalida } from "../errors/errores-http";
import { aplicacionRepository } from "../repositories/aplicacion.repository";
import { FiltrosAplicacionDto } from "../dtos/aplicacion.dto";

export const aplicacionService = {
  async listarAplicaciones(idUsuario: number, rolUsuario: string) {
    const rolLower = String(rolUsuario || "").toLowerCase().trim();
    const esEnfermeroRegular =
      rolLower.includes("enfermero") && !rolLower.includes("jefe") && !rolLower.includes("admin");

    const filtros: FiltrosAplicacionDto = {};
    if (esEnfermeroRegular && idUsuario > 0) {
      filtros.id_enfermero = idUsuario;
    }

    return await aplicacionRepository.listarConFiltros(filtros);
  },

  async actualizarEstado(idAplicacion: number, estado: string, observaciones?: string) {
    if (!idAplicacion || !estado) {
      throw new ErrorSolicitudInvalida("El ID de aplicación y el nuevo estado son obligatorios.");
    }

    const estadoLower = estado.toLowerCase().trim();
    const fechaAplicacion = estadoLower === "aplicada" ? new Date() : null;

    return await ejecutarTransaccion(async (client) => {
      // 1. Actualizar el estado de la aplicación
      const queryApp = `
        UPDATE aplicacion
        SET estado = $1,
            observacion = COALESCE($2, observacion),
            fecha_hora_aplicacion = COALESCE($3, fecha_hora_aplicacion)
        WHERE id_aplicacion = $4
        RETURNING *;
      `;

      const resApp = await client.query(queryApp, [
        estadoLower,
        observaciones || null,
        fechaAplicacion,
        idAplicacion,
      ]);

      if (resApp.rows.length === 0) {
        throw new ErrorNoEncontrado("La aplicación médica solicitada no existe.");
      }

      const aplicacionActualizada = resApp.rows[0];

      // 2. Si la aplicación fue marcada como 'aplicada', comprobamos si debemos pasar la orden a 'en_proceso'
      if (estadoLower === "aplicada") {
        const queryOrdenInfo = `
          SELECT om.id_orden, om.estado AS estado_orden
          FROM aplicacion a
          JOIN detalle_orden dt ON a.id_detalle_orden = dt.id_detalle_orden
          JOIN orden_medica om ON dt.id_orden = om.id_orden
          WHERE a.id_aplicacion = $1;
        `;
        const resOrdenInfo = await client.query(queryOrdenInfo, [idAplicacion]);

        if (resOrdenInfo.rows.length > 0) {
          const { id_orden, estado_orden } = resOrdenInfo.rows[0];

          if (estado_orden === "programada" || estado_orden === "activa") {
            await client.query(
              `UPDATE orden_medica SET estado = 'en_proceso' WHERE id_orden = $1`,
              [id_orden]
            );
          }
        }
      }

      return aplicacionActualizada;
    });
  },

async asignarEnfermeroManual(idAplicacion: number, idEnfermero: number) {
    if (!idAplicacion || !idEnfermero) {
      throw new ErrorSolicitudInvalida("El ID de aplicación y el ID del enfermero son obligatorios.");
    }

    return await ejecutarTransaccion(async (client) => {
      // 1. Verificar que la aplicación exista
      const checkApp = await client.query(
        `SELECT id_aplicacion FROM aplicacion WHERE id_aplicacion = $1`,
        [idAplicacion]
      );
      if (checkApp.rows.length === 0) {
        throw new ErrorNoEncontrado("La aplicación médica solicitada no existe.");
      }

      // 2. Verificar que el usuario enfermero exista
      const checkEnf = await client.query(
        `SELECT id_usuario FROM usuarios WHERE id_usuario = $1`,
        [idEnfermero]
      );
      if (checkEnf.rows.length === 0) {
        throw new ErrorNoEncontrado("El usuario enfermero seleccionado no existe.");
      }

      // 3. Comprobar si ya existe una asignación previa para esta aplicación
      const checkAsignacion = await client.query(
        `SELECT id_asignacion FROM asignacion_aplicacion WHERE id_aplicacion = $1`,
        [idAplicacion]
      );

      let resAsignacion;
      if (checkAsignacion.rows.length > 0) {
        // Actualizar el enfermero asignado si ya existía registro
        const updateQuery = `
          UPDATE asignacion_aplicacion 
          SET id_enfermero = $1 
          WHERE id_aplicacion = $2 
          RETURNING *;
        `;
        resAsignacion = await client.query(updateQuery, [idEnfermero, idAplicacion]);
      } else {
        // Insertar nuevo registro si no existía
        const insertQuery = `
          INSERT INTO asignacion_aplicacion (id_aplicacion, id_enfermero)
          VALUES ($1, $2)
          RETURNING *;
        `;
        resAsignacion = await client.query(insertQuery, [idAplicacion, idEnfermero]);
      }

      return resAsignacion.rows[0];
    });
  },

  async programarCronogramaYGenerarAplicaciones(idDetalleOrden: number, fechaInicio: string) {
    if (!fechaInicio) {
      throw new ErrorSolicitudInvalida("Debe proporcionar la fecha y hora de inicio del tratamiento.");
    }

    return await ejecutarTransaccion(async (client) => {
      const updateDetalle = `
        UPDATE detalle_orden 
        SET fecha_inicio = $1 
        WHERE id_detalle_orden = $2 
        RETURNING id_orden, frecuencia_horas, total_aplicaciones;
      `;
      const resDetalle = await client.query(updateDetalle, [fechaInicio, idDetalleOrden]);

      if (resDetalle.rows.length === 0) {
        throw new ErrorNoEncontrado("El detalle de la orden médica no existe.");
      }

      const { id_orden, frecuencia_horas, total_aplicaciones } = resDetalle.rows[0];

      await client.query(
        `UPDATE orden_medica SET estado = 'programada' WHERE id_orden = $1`,
        [id_orden]
      );

      const freqHoras = Number(frecuencia_horas) || 8;
      const totalDosis = Number(total_aplicaciones) || 1;

      await client.query(`DELETE FROM aplicacion WHERE id_detalle_orden = $1`, [idDetalleOrden]);

      const fechaBase = new Date(fechaInicio);
      const aplicacionesCreadas = [];

      for (let i = 0; i < totalDosis; i++) {
        const fechaProgramada = new Date(
          fechaBase.getTime() + i * freqHoras * 60 * 60 * 1000
        );

        const queryAplicacion = `
          INSERT INTO aplicacion (id_detalle_orden, fecha_hora_programada, estado, observacion)
          VALUES ($1, $2, 'pendiente', 'Pendiente de aplicación')
          RETURNING *;
        `;
        const resApp = await client.query(queryAplicacion, [idDetalleOrden, fechaProgramada]);
        aplicacionesCreadas.push(resApp.rows[0]);
      }

      return {
        mensaje: "Fecha de inicio asignada y cronograma de aplicaciones generado con éxito.",
        total_aplicaciones_generadas: aplicacionesCreadas.length,
        aplicaciones: aplicacionesCreadas,
      };
    });
  },
};