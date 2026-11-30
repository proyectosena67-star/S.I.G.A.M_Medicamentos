import { pool, ejecutarTransaccion } from "../data/base-datos";
import { ErrorNoEncontrado, ErrorSolicitudInvalida } from "../errors/errores-http";

export const aplicacionService = {
  async listarAplicaciones(idUsuario: number, rolUsuario: string) {
    const esJefeOAdmin =
      rolUsuario === "Enfermero Jefe" ||
      rolUsuario === "Administrador" ||
      rolUsuario === "Medico";

    let query = `
      SELECT DISTINCT
        a.id_aplicacion,
        a.id_detalle_orden,
        a.fecha_hora_programada,
        a.fecha_hora_aplicacion,
        a.estado,
        a.observacion AS observaciones,
        d.id_orden,
        d.dosis_cantidad,
        d.dosis_unidad,
        d.frecuencia_horas,
        d.total_aplicaciones,
        m.nombre_generico AS medicamento_nombre,
        m.nombre_comercial AS medicamento_comercial,
        v.nombre AS via_administracion,
        pr.nombre AS presentacion,
        p.id_paciente,
        p.nombres AS paciente_nombres,
        p.apellidos AS paciente_apellidos,
        p.documento AS paciente_documento
      FROM aplicacion a
      INNER JOIN detalle_orden d ON a.id_detalle_orden = d.id_detalle_orden
      INNER JOIN orden_medica om ON d.id_orden = om.id_orden
      INNER JOIN pacientes p ON om.id_paciente = p.id_paciente
      INNER JOIN medicamentos m ON d.id_medicamento = m.id_medicamento
      LEFT JOIN via_administracion v ON d.id_via = v.id_via
      LEFT JOIN presentacion pr ON d.id_presentacion = pr.id_presentacion
    `;

    const params: any[] = [];

    // Si NO es jefe o admin, filtramos por la tabla intermedia de asignación de enfermeros
    if (!esJefeOAdmin) {
      query += `
        INNER JOIN asignacion_aplicacion aa ON a.id_aplicacion = aa.id_aplicacion
        WHERE aa.id_enfermero = $1
      `;
      params.push(idUsuario);
    }

    query += ` ORDER BY a.fecha_hora_programada ASC NULLS FIRST, a.id_aplicacion ASC;`;

    const { rows } = await pool.query(query, params);
    return rows;
  },

  async actualizarEstado(idAplicacion: number, estado: string, observaciones?: string) {
    if (!estado) {
      throw new ErrorSolicitudInvalida("El nuevo estado de la aplicación es obligatorio.");
    }

    const estadoNormalizado = estado.toLowerCase().trim();
    const fechaAplicada = estadoNormalizado === "aplicada" || estadoNormalizado === "administrada" 
      ? new Date() 
      : null;

    const query = `
      UPDATE aplicacion
      SET 
        estado = $1,
        fecha_hora_aplicacion = COALESCE($2, fecha_hora_aplicacion),
        observacion = COALESCE($3, observacion)
      WHERE id_aplicacion = $4
      RETURNING *;
    `;

    const { rows } = await pool.query(query, [
      estadoNormalizado,
      fechaAplicada,
      observaciones || null,
      idAplicacion,
    ]);

    if (rows.length === 0) {
      throw new ErrorNoEncontrado("No se encontró la aplicación médica especificada.");
    }

    return rows[0];
  },

  async programarCronograma(idDetalleOrden: number, fechaInicio: string) {
    if (!fechaInicio) {
      throw new ErrorSolicitudInvalida("Debe proporcionar la fecha y hora de inicio para la primera aplicación.");
    }

    return await ejecutarTransaccion(async (client) => {
      const resDetalle = await client.query(
        `SELECT frecuencia_horas FROM detalle_orden WHERE id_detalle_orden = $1`,
        [idDetalleOrden]
      );

      if (resDetalle.rows.length === 0) {
        throw new ErrorNoEncontrado("El detalle de la orden médica no existe.");
      }

      const frecuenciaHoras = Number(resDetalle.rows[0].frecuencia_horas) || 8;

      const resAplicaciones = await client.query(
        `SELECT id_aplicacion FROM aplicacion WHERE id_detalle_orden = $1 ORDER BY id_aplicacion ASC`,
        [idDetalleOrden]
      );

      if (resAplicaciones.rows.length === 0) {
        throw new ErrorNoEncontrado("No hay aplicaciones registradas para programar en este medicamento.");
      }

      const fechaBase = new Date(fechaInicio);

      for (let i = 0; i < resAplicaciones.rows.length; i++) {
        const fechaProgramada = new Date(
          fechaBase.getTime() + i * frecuenciaHoras * 60 * 60 * 1000
        );

        await client.query(
          `UPDATE aplicacion SET fecha_hora_programada = $1 WHERE id_aplicacion = $2`,
          [fechaProgramada, resAplicaciones.rows[i].id_aplicacion]
        );
      }

      return {
        mensaje: "Cronograma de aplicaciones programado correctamente según la frecuencia.",
        total_programadas: resAplicaciones.rows.length,
      };
    });
  },
};