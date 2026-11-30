import { Request, Response, NextFunction } from "express";
import { asignacionAplicacionService } from "../services/asignacion-aplicacion.service";

export const asignacionAplicacionController = {
  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const cronograma = await asignacionAplicacionService.listarCronograma();
      res.json(cronograma);
    } catch (error) {
      next(error);
    }
  },

  async listarTurnos(req: Request, res: Response, next: NextFunction) {
    try {
      const turnos = await asignacionAplicacionService.listarTurnos();
      res.json(turnos);
    } catch (error) {
      next(error);
    }
  },

  async listarEnfermeros(req: Request, res: Response, next: NextFunction) {
    try {
      const enfermeros = await asignacionAplicacionService.listarEnfermeros();
      res.json(enfermeros);
    } catch (error) {
      next(error);
    }
  },

  async crearTurno(req: Request, res: Response, next: NextFunction) {
    try {
      const rolUsuario = req.usuario?.rol || "";
      const resultado = await asignacionAplicacionService.crearTurno(req.body, rolUsuario);
      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  },

  async actualizarTurno(req: Request, res: Response, next: NextFunction) {
    try {
      const idTurno = Number(req.params.id);
      const { id_enfermero } = req.body;
      const rolUsuario = req.usuario?.rol || "";

      const resultado = await asignacionAplicacionService.actualizarTurno(
        idTurno,
        Number(id_enfermero),
        rolUsuario
      );
      res.json(resultado);
    } catch (error) {
      next(error);
    }
  }
};