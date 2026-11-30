import { pool } from "../data/base-datos";
import { ErrorSolicitudInvalida, ErrorNoEncontrado } from "../errors/errores-http";

export const asignacionAplicacionService = {
  // Lista únicamente los turnos de enfermería en el cronograma/calendario
  async listarCronograma() {
    const query = `
      SELECT t.id_turno, t.fecha, t.hora_inicio, t.hora_fin, t.estado,
             u.id_usuario, u.nombres || ' ' || u.apellidos AS enfermero_asignado
      FROM turno_enfermeria t
      LEFT JOIN usuarios u ON u.id_usuario = t.id_enfermero
      ORDER BY t.fecha DESC, t.hora_inicio ASC;
    `;
    const res = await pool.query(query);
    return res.rows;
  },

  async listarTurnos() {
    const res = await pool.query(`SELECT * FROM turno_enfermeria ORDER BY fecha DESC, hora_inicio ASC`);
    return res.rows;
  },

  async listarEnfermeros() {
    const res = await pool.query(
      `SELECT id_usuario, nombres, apellidos FROM usuarios WHERE id_rol = 4`
    );
    return res.rows;
  },

async crearTurno(datos: { id_enfermero: number; fecha: string; hora_inicio: string; hora_fin: string }, rolUsuario: string) {
    if (rolUsuario !== "Enfermero Jefe" && rolUsuario !== "Administrador") {
      throw new ErrorSolicitudInvalida("Acceso denegado: Solo la Enfermera Jefe puede crear turnos.");
    }

    const query = `
      INSERT INTO turno_enfermeria (id_enfermero, fecha, hora_inicio, hora_fin, estado)
      VALUES ($1, $2, $3, $4, 'Asignado')
      RETURNING *;
    `;
    const res = await pool.query(query, [datos.id_enfermero, datos.fecha, datos.hora_inicio, datos.hora_fin]);
    return { mensaje: "Turno creado exitosamente", turno: res.rows[0] };
  },

  // Método para actualizar un turno asignado a otro enfermero directamente desde el calendario
  async actualizarTurno(idTurno: number, idEnfermero: number, rolUsuario: string) {
    if (rolUsuario !== "Enfermero Jefe" && rolUsuario !== "Administrador") {
      throw new ErrorSolicitudInvalida("Acceso denegado: Solo la Enfermera Jefe puede modificar turnos.");
    }

    const query = `
      UPDATE turno_enfermeria 
      SET id_enfermero = $1, estado = 'Asignado'
      WHERE id_turno = $2
      RETURNING *;
    `;
    const res = await pool.query(query, [idEnfermero, idTurno]);
    if (res.rows.length === 0) throw new ErrorNoEncontrado("Turno no encontrado");
    
    return { mensaje: "Turno actualizado con éxito", turno: res.rows[0] };
  }
};