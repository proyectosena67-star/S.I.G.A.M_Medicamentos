// backend/src/controllers/estadisticas.controller.ts
import { pool } from "../data/base-datos";

export const estadisticasController = {
  async obtenerKpis(req: any, res: any) {
    try {
      // 1. Stock crítico: Lotes cuyo stock actual sea menor o igual al stock mínimo del medicamento
      const resStockCritico = await pool.query(`
        SELECT COUNT(DISTINCT m.id_medicamento) as total
        FROM medicamentos m
        JOIN lotes_medicamento l ON m.id_medicamento = l.id_medicamento
        WHERE l.stock_actual <= m.stock_minimo;
      `);

      // 2. Usuarios activos totales
      const resUsuarios = await pool.query(`
        SELECT COUNT(*) as total FROM usuarios WHERE estado = true;
      `);

      // 3. Lotes próximos a vencer (ej. en los próximos 30 días o fecha menor a actual + 30 días)
      const resLotesVencer = await pool.query(`
        SELECT COUNT(*) as total FROM lotes_medicamento 
        WHERE fecha_vence <= CURRENT_DATE + INTERVAL '30 days';
      `);

      // 4. Órdenes médicas totales o activas
      const resOrdenes = await pool.query(`
        SELECT COUNT(*) as total FROM orden_medica WHERE estado = 'activa';
      `);

      // 5. Aplicaciones pendientes del día
      const resAppsPendientes = await pool.query(`
        SELECT COUNT(*) as total FROM aplicacion WHERE estado = 'pendiente';
      `);

      res.json({
        stockCritico: Number(resStockCritico.rows[0].total),
        usuariosActivos: Number(resUsuarios.rows[0].total),
        lotesPorVencer: Number(resLotesVencer.rows[0].total),
        ordenesActivas: Number(resOrdenes.rows[0].total),
        aplicacionesPendientes: Number(resAppsPendientes.rows[0].total),
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Error al calcular las métricas del dashboard" });
    }
  }
};