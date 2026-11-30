import { Request, Response, NextFunction } from "express";
import { pool } from "../data/base-datos";

export const catalogoController = {
  async listarVias(req: Request, res: Response, next: NextFunction) {
    try {
      const resultado = await pool.query(
        "SELECT id_via, nombre FROM via_administracion ORDER BY id_via ASC;"
      );
      res.json(resultado.rows);
    } catch (error) {
      next(error);
    }
  },

  async listarPresentaciones(req: Request, res: Response, next: NextFunction) {
    try {
      const resultado = await pool.query(
        "SELECT id_presentacion, nombre FROM presentacion ORDER BY id_presentacion ASC;"
      );
      res.json(resultado.rows);
    } catch (error) {
      next(error);
    }
  },
};