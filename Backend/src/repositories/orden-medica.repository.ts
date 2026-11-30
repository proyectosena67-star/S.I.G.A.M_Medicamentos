import { pool } from "../data/base-datos";
import { FiltrosOrdenDto } from "../dtos/orden-medica.dto";

export const ordenMedicaRepository = {
  async listarConFiltros(filtros: FiltrosOrdenDto) {
    let query = `
      SELECT 
        om.id_orden,
        om.fecha_creacion,
        om.estado,
        p.id_paciente,
        p.nombres AS paciente_nombres,
        p.apellidos AS paciente_apellidos,
        p.documento AS paciente_documento,
        p.tipo_documento AS paciente_tipo_documento,
        u.nombres AS medico_nombres,
        u.apellidos AS medico_apellidos,
        json_agg(
          json_build_object(
            'id_detalle_orden', d.id_detalle_orden,
            'dosis_cantidad', d.dosis_cantidad,
            'dosis_unidad', d.dosis_unidad,
            'frecuencia_horas', d.frecuencia_horas,
            'total_aplicaciones', d.total_aplicaciones,
            'observaciones', d.observaciones,
            'medicamento', m.nombre_generico,
            'nombre_comercial', m.nombre_comercial,
            'via', v.nombre,
            'presentacion', pr.nombre
          )
        ) AS detalles_orden
      FROM orden_medica om
      JOIN pacientes p ON om.id_paciente = p.id_paciente
      JOIN usuarios u ON om.id_usuario = u.id_usuario
      LEFT JOIN detalle_orden d ON om.id_orden = d.id_orden
      LEFT JOIN medicamentos m ON d.id_medicamento = m.id_medicamento
      LEFT JOIN via_administracion v ON d.id_via = v.id_via
      LEFT JOIN presentacion pr ON d.id_presentacion = pr.id_presentacion
      GROUP BY om.id_orden, p.id_paciente, u.id_usuario
      ORDER BY om.fecha_creacion DESC;
    `;

    const { rows } = await pool.query(query);
    return rows;
  },

  async buscarConNombres(id: number) {
    const query = `
      SELECT 
        om.id_orden,
        om.fecha_creacion,
        om.estado,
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
    return rows[0] || null;
  },

  async actualizar(id: number, datos: { estado?: string }) {
    const query = `
      UPDATE orden_medica 
      SET estado = COALESCE($1, estado)
      WHERE id_orden = $2
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [datos.estado, id]);
    return rows[0] || null;
  }
};