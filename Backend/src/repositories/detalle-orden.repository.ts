import { pool } from "../data/base-datos";
import { Ejecutor } from "../data/base-datos";

export const detalleOrdenRepository = {
  async crear(datos: {
    id_orden: number;
    id_medicamento: number;
    id_via: number;
    id_presentacion: number;
    dosis_cantidad: number;
    dosis_unidad: string;
    frecuencia_horas: number;
    total_aplicaciones: number;
    observaciones?: string;
    fecha_inicio?: string | Date | null;
  }, ejecutor: Ejecutor = pool) {
    const query = `
      INSERT INTO detalle_orden (
        id_orden, id_medicamento, id_via, id_presentacion, 
        dosis_cantidad, dosis_unidad, frecuencia_horas, 
        total_aplicaciones, observaciones, fecha_inicio
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *;
    `;
    const valores = [
      datos.id_orden,
      datos.id_medicamento,
      datos.id_via,
      datos.id_presentacion,
      datos.dosis_cantidad,
      datos.dosis_unidad,
      datos.frecuencia_horas,
      datos.total_aplicaciones,
      datos.observaciones || null,
      datos.fecha_inicio || null
    ];
    const resultado = await ejecutor.query(query, valores);
    return resultado.rows[0];
  },

  async listarPorOrden(idOrden: number, ejecutor: Ejecutor = pool) {
    const query = `
      SELECT 
        d.*,
        m.nombre_generico, m.nombre_comercial,
        v.nombre AS via_nombre,
        p.nombre AS presentacion_nombre
      FROM detalle_orden d
      JOIN medicamentos m ON d.id_medicamento = m.id_medicamento
      JOIN via_administracion v ON d.id_via = v.id_via
      JOIN presentacion p ON d.id_presentacion = p.id_presentacion
      WHERE d.id_orden = $1;
    `;
    const resultado = await ejecutor.query(query, [idOrden]);
    return resultado.rows;
  },

  // Método clave para que el Enfermero Jefe programe la fecha de inicio y genere el cronograma
  async programarFechaInicio(idDetalle: number, fechaInicio: string | Date, ejecutor: Ejecutor = pool) {
    const query = `
      UPDATE detalle_orden 
      SET fecha_inicio = $1 
      WHERE id_detalle_orden = $2 
      RETURNING *;
    `;
    const resultado = await ejecutor.query(query, [fechaInicio, idDetalle]);
    return resultado.rows[0];
  }
};