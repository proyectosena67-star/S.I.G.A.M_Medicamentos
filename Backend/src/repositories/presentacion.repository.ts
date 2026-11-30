import { pool } from "../data/base-datos";

export const presentacionRepository = {
  async buscarPorId(id: number) {
    const resultado = await pool.query(
      "SELECT * FROM presentacion WHERE id_presentacion = $1",
      [id]
    );
    return resultado.rows[0] || null;
  },
};