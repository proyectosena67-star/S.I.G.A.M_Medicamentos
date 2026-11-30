import { Request, Response, NextFunction } from "express";
import { aplicacionService } from "../services/aplicacion.service";

export const aplicacionController = {
  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const usuarioReq = (req as any).usuario || {};
      const idUsuario = Number(usuarioReq.id || usuarioReq.id_usuario || 0);
      const rolUsuario = String(usuarioReq.rol || "");

      // Pasa el id y el rol al servicio para aplicar el filtro por enfermero a cargo si corresponde
      const aplicaciones = await aplicacionService.listarAplicaciones(idUsuario, rolUsuario);
      res.json(aplicaciones);
    } catch (error) {
      next(error);
    }
  },

  async cambiarEstado(req: Request, res: Response, next: NextFunction) {
    try {
      const idAplicacion = Number(req.params.id);
      const { estado, observaciones } = req.body;

      const resultado = await aplicacionService.actualizarEstado(idAplicacion, estado, observaciones);
      res.json({ mensaje: "Estado de aplicación actualizado con éxito", aplicacion: resultado });
    } catch (error) {
      next(error);
    }
  }
};