import { Request, Response, NextFunction } from "express";
import { ordenMedicaService } from "../services/orden-medica.service";

export const ordenMedicaController = {
  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const filtros = req.query;
      const ordenes = await ordenMedicaService.listar(filtros);
      res.json(ordenes);
    } catch (error) {
      next(error);
    }
  },

  async obtener(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const resultado = await ordenMedicaService.obtener(id);
      res.json(resultado);
    } catch (error) {
      next(error);
    }
  },

async crear(req: Request, res: Response, next: NextFunction) {
    try {
      const usuarioReq = (req as any).usuario || {};
      const idMedico = Number(usuarioReq.id_usuario || usuarioReq.id || 0);
      
      if (!idMedico) {
        return res.status(401).json({ mensaje: "Usuario no autenticado o rol inválido" });
      }

      const datosOrden = req.body;
      const nuevaOrden = await ordenMedicaService.crear(idMedico, datosOrden);
      res.status(201).json(nuevaOrden);
    } catch (error) {
      next(error);
    }
  },

  async cambiarEstado(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { estado } = req.body;
      const ordenActualizada = await ordenMedicaService.cambiarEstado(id, estado);
      res.json(ordenActualizada);
    } catch (error) {
      next(error);
    }
  },
};