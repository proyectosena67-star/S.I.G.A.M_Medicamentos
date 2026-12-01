import { Request, Response, NextFunction } from "express";
import { ordenMedicaService } from "../services/orden-medica.service";

export const ordenMedicaController = {
async listar(req: Request, res: Response, next: NextFunction) {
  try {
    const usuarioReq = (req as any).usuario || (req as any).user || {};
    // Captura segura del ID de usuario sin importar cómo se guarde en el token
    const idUsuario = Number(usuarioReq.id_usuario || usuarioReq.id || usuarioReq.sub || 0);
    // Captura segura del rol
    const rolUsuario = String(usuarioReq.rol || usuarioReq.role || "");

    const ordenes = await ordenMedicaService.listar(idUsuario, rolUsuario);
    res.json(ordenes || []);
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
      const usuarioReq = (req as any).usuario || (req as any).user || {};
      const idMedico = Number(usuarioReq.id_usuario || usuarioReq.id || usuarioReq.sub || 0);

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

  // Acción exclusiva del Enfermero Jefe / Administrador para asignar fecha_inicio y generar aplicaciones
  async asignarFechaInicio(req: Request, res: Response, next: NextFunction) {
    try {
      const idDetalle = Number(req.params.idDetalle);
      const { fecha_inicio } = req.body;

      if (!fecha_inicio) {
        return res.status(400).json({ mensaje: "La fecha de inicio es obligatoria." });
      }

      const resultado = await ordenMedicaService.asignarFechaYGenerarAplicaciones(idDetalle, fecha_inicio);
      res.json(resultado);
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