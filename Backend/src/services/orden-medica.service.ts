import { pool, ejecutarTransaccion } from "../data/base-datos";
import { ErrorNoEncontrado, ErrorSolicitudInvalida } from "../errors/errores-http";

export const ordenMedicaService = {
  async listar(idUsuario: number, rolUsuario: string) {
    const rolLower = String(rolUsuario || "").toLowerCase().trim();
    const esMedico = rolLower.includes("medico") || rolLower.includes("médico");

    let query = `
      SELECT 
        om.id_orden,
        om.id_usuario,
        om.fecha_creacion,
        om.estado,
        om.detalles,
        p.id_paciente,
        COALESCE(p.nombres, 'Paciente') AS paciente_nombres,
        COALESCE(p.apellidos, 'Desconocido') AS paciente_apellidos,
        COALESCE(p.documento, 'S/D') AS paciente_documento,
        COALESCE(u.nombres, 'Médico') AS medico_nombres,
        COALESCE(u.apellidos, 'Sistema') AS medico_apellidos
      FROM orden_medica om
      LEFT JOIN pacientes p ON om.id_paciente = p.id_paciente
      LEFT JOIN usuarios u ON om.id_usuario = u.id_usuario
    `;

    const params: any[] = [];
    if (esMedico && idUsuario > 0) {
      query += ` WHERE om.id_usuario = $1`;
      params.push(idUsuario);
    }

    query += ` ORDER BY om.fecha_creacion DESC;`;
    const { rows: ordenes } = await pool.query(query, params);

    if (!ordenes || ordenes.length === 0) return [];

    const ordenesConDetalles = await Promise.all(
      ordenes.map(async (orden) => {
        const queryDetalles = `
          SELECT 
            d.id_detalle_orden,
            d.id_orden,
            d.id_medicamento,
            d.id_via,
            d.id_presentacion,
            d.dosis_cantidad,
            d.dosis_unidad,
            d.frecuencia_horas,
            d.total_aplicaciones,
            d.fecha_inicio,
            d.observaciones,
            m.nombre_generico AS medicamento,
            m.nombre_comercial,
            v.nombre AS via,
            pr.nombre AS presentacion
          FROM detalle_orden d
          LEFT JOIN medicamentos m ON d.id_medicamento = m.id_medicamento
          LEFT JOIN via_administracion v ON d.id_via = v.id_via
          LEFT JOIN presentacion pr ON d.id_presentacion = pr.id_presentacion
          WHERE d.id_orden = $1;
        `;
        const { rows: detalles } = await pool.query(queryDetalles, [orden.id_orden]);

        const detallesConAplicaciones = await Promise.all(
          detalles.map(async (det) => {
            const queryApps = `
              SELECT 
                a.id_aplicacion,
                a.fecha_hora_programada,
                a.fecha_hora_aplicacion,
                a.estado,
                a.observacion,
                aa.id_enfermero,
                u.nombres AS enfermero_nombres,
                u.apellidos AS enfermero_apellidos
              FROM aplicacion a
              LEFT JOIN asignacion_aplicacion aa ON a.id_aplicacion = aa.id_aplicacion
              LEFT JOIN usuarios u ON aa.id_enfermero = u.id_usuario
              WHERE a.id_detalle_orden = $1
              ORDER BY a.fecha_hora_programada ASC;
            `;
            const { rows: aplicaciones } = await pool.query(queryApps, [det.id_detalle_orden]);
            return {
              ...det,
              aplicaciones: aplicaciones || []
            };
          })
        );

        return {
          ...orden,
          detalles_orden: detallesConAplicaciones,
        };
      })
    );

    return ordenesConDetalles;
  },

  async obtener(id: number) {
    const query = `
      SELECT 
        om.id_orden,
        om.id_usuario,
        om.fecha_creacion,
        om.estado,
        om.detalles,
        p.id_paciente,
        p.nombres AS paciente_nombres,
        p.apellidos AS paciente_apellidos,
        p.documento AS paciente_documento,
        u.nombres AS medico_nombres,
        u.apellidos AS medico_apellidos
      FROM orden_medica om
      JOIN pacientes p ON om.id_paciente = p.id_paciente
      JOIN usuarios u ON om.id_usuario = u.id_usuario
      WHERE om.id_orden = $1;
    `;
    const { rows } = await pool.query(query, [id]);
    if (rows.length === 0) {
      throw new ErrorNoEncontrado("La orden médica especificada no existe.");
    }
    return rows[0];
  },

  async crear(idUsuario: number, datosOrden: any) {
    const { id_paciente, detalles, medicamentos } = datosOrden;

    if (!id_paciente || !medicamentos || medicamentos.length === 0) {
      throw new ErrorSolicitudInvalida("El paciente y al menos un medicamento son obligatorios.");
    }

    return await ejecutarTransaccion(async (client) => {
      const queryOrden = `
        INSERT INTO orden_medica (id_usuario, id_paciente, detalles, estado)
        VALUES ($1, $2, $3, 'activa')
        RETURNING *;
      `;
      const resOrden = await client.query(queryOrden, [idUsuario, id_paciente, detalles || null]);
      const nuevaOrden = resOrden.rows[0];

      const detallesCreados = [];
      for (const med of medicamentos) {
        const queryDetalle = `
          INSERT INTO detalle_orden 
            (id_orden, id_medicamento, id_via, id_presentacion, dosis_cantidad, dosis_unidad, frecuencia_horas, total_aplicaciones, observaciones, fecha_inicio)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL)
          RETURNING *;
        `;
        const resDetalle = await client.query(queryDetalle, [
          nuevaOrden.id_orden,
          med.id_medicamento,
          med.id_via,
          med.id_presentacion,
          med.dosis_cantidad,
          med.dosis_unidad,
          med.frecuencia_horas,
          med.total_aplicaciones,
          med.observaciones || null,
        ]);
        detallesCreados.push(resDetalle.rows[0]);
      }

      return {
        ...nuevaOrden,
        detalles_orden: detallesCreados,
      };
    });
  },

  async asignarFechaYGenerarAplicaciones(idDetalleOrden: number, fechaInicioStr: string) {
    return await ejecutarTransaccion(async (client) => {
      const updateDetalle = `
        UPDATE detalle_orden 
        SET fecha_inicio = $1 
        WHERE id_detalle_orden = $2 
        RETURNING *;
      `;
      const resDetalle = await client.query(updateDetalle, [fechaInicioStr, idDetalleOrden]);
      if (resDetalle.rows.length === 0) {
        throw new ErrorNoEncontrado("Detalle de orden médica no encontrado.");
      }
      const detalle = resDetalle.rows[0];

      // Actualizar el estado de la orden principal a 'programada'
      await client.query(
        `UPDATE orden_medica SET estado = 'programada' WHERE id_orden = $1`,
        [detalle.id_orden]
      );

      const fechaBase = new Date(fechaInicioStr);
      const totalAplicaciones = Number(detalle.total_aplicaciones);
      const frecuenciaHoras = Number(detalle.frecuencia_horas);

      const aplicacionesGeneradas = [];

      for (let i = 0; i < totalAplicaciones; i++) {
        const horaProgramada = new Date(fechaBase.getTime() + i * frecuenciaHoras * 3600 * 1000);
        const fechaSql = horaProgramada.toISOString().split("T")[0];
        const horaSql = horaProgramada.toTimeString().split(" ")[0];

        const queryTurno = `
          SELECT id_enfermero, id_turno FROM turno_enfermeria 
          WHERE fecha = $1 AND hora_inicio <= $2 AND hora_fin >= $2
          LIMIT 1;
        `;
        const resTurno = await client.query(queryTurno, [fechaSql, horaSql]);

        let idEnfermero = null;
        let idTurno = null;

        if (resTurno.rows.length > 0) {
          idEnfermero = resTurno.rows[0].id_enfermero;
          idTurno = resTurno.rows[0].id_turno;
        }

        const insertApp = `
          INSERT INTO aplicacion (id_detalle_orden, fecha_hora_programada, estado, observacion)
          VALUES ($1, $2, $3, $4)
          RETURNING *;
        `;
        const resApp = await client.query(insertApp, [
          idDetalleOrden,
          horaProgramada,
          "pendiente",
          resTurno.rows.length > 0 ? "Asignado automáticamente por turno" : "Sin enfermero en turno - Requiere asignación manual"
        ]);
        const nuevaApp = resApp.rows[0];

        if (idEnfermero) {
          const insertAsignacion = `
            INSERT INTO asignacion_aplicacion (id_aplicacion, id_enfermero, id_turno, estado)
            VALUES ($1, $2, $3, 'Asignada');
          `;
          await client.query(insertAsignacion, [nuevaApp.id_aplicacion, idEnfermero, idTurno]);
        }

        aplicacionesGeneradas.push(nuevaApp);
      }

      return {
        detalle,
        aplicaciones: aplicacionesGeneradas,
      };
    });
  },

  async cambiarEstado(id: number, estado: string) {
    if (!estado) {
      throw new ErrorSolicitudInvalida("El estado es obligatorio.");
    }

    const query = `
      UPDATE orden_medica 
      SET estado = $1 
      WHERE id_orden = $2 
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [estado, id]);

    if (rows.length === 0) {
      throw new ErrorNoEncontrado("No se encontró la orden médica para actualizar.");
    }

    return rows[0];
  },

  async actualizarTurnoOEnfermeroAsignado(idOrden: number, idEnfermero: number, rolUsuario: string) {
    const query = `
      UPDATE orden_medica 
      SET id_usuario = COALESCE(NULLIF($1, 0), id_usuario)
      WHERE id_orden = $2
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [idEnfermero, idOrden]);
    if (rows.length === 0) {
      throw new ErrorNoEncontrado("No se encontró la orden médica especificada.");
    }
    return rows[0];
  },
};