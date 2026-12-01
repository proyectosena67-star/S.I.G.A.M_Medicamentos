import { pool } from "../data/base-datos";
import { FiltrosAplicacionDto } from "../dtos/aplicacion.dto";

export const aplicacionRepository = {
  async listarConFiltros(filtros: FiltrosAplicacionDto) {
    let query = `
      SELECT 
        a.id_aplicacion,
        a.id_detalle_orden,
        a.fecha_hora_programada,
        a.fecha_hora_aplicacion,
        a.estado,
        a.observacion,
        p.id_paciente,
        COALESCE(p.nombres, 'Paciente') AS paciente_nombres,
        COALESCE(p.apellidos, 'Desconocido') AS paciente_apellidos,
        COALESCE(p.documento, 'S/D') AS paciente_documento,
        m.nombre_generico AS medicamento,
        m.nombre_comercial,
        v.nombre AS via,
        pr.nombre AS presentacion,
        dt.dosis_cantidad,
        dt.dosis_unidad,
        aa.id_enfermero,
        u.nombres AS enfermero_nombres,
        u.apellidos AS enfermero_apellidos
      FROM aplicacion a
      JOIN detalle_orden dt ON a.id_detalle_orden = dt.id_detalle_orden
      JOIN orden_medica om ON dt.id_orden = om.id_orden
      JOIN pacientes p ON om.id_paciente = p.id_paciente
      LEFT JOIN medicamentos m ON dt.id_medicamento = m.id_medicamento
      LEFT JOIN via_administracion v ON dt.id_via = v.id_via
      LEFT JOIN presentacion pr ON dt.id_presentacion = pr.id_presentacion
      LEFT JOIN asignacion_aplicacion aa ON a.id_aplicacion = aa.id_aplicacion
      LEFT JOIN usuarios u ON aa.id_enfermero = u.id_usuario
    `;

    const condiciones: string[] = [];
    const params: any[] = [];

    if (filtros.id_enfermero) {
      params.push(filtros.id_enfermero);
      condiciones.push(`aa.id_enfermero = $${params.length}`);
    }

    if (filtros.estado) {
      params.push(filtros.estado);
      condiciones.push(`a.estado = $${params.length}`);
    }

    if (condiciones.length > 0) {
      query += ` WHERE ` + condiciones.join(" AND ");
    }

    query += ` ORDER BY a.fecha_hora_programada ASC;`;

    const { rows } = await pool.query(query, params);
    return rows;
  },

  async obtenerPorId(idAplicacion: number) {
    const query = `
      SELECT 
        a.*,
        dt.id_orden
      FROM aplicacion a
      JOIN detalle_orden dt ON a.id_detalle_orden = dt.id_detalle_orden
      WHERE a.id_aplicacion = $1;
    `;
    const { rows } = await pool.query(query, [idAplicacion]);
    return rows[0] || null;
  }
};