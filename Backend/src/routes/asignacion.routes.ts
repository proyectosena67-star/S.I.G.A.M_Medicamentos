import { Router } from "express";
import { asignacionAplicacionController } from "../controllers/asignacion-aplicacion.controller";
import { autenticar } from "../middlewares/autenticacion.middleware";
import { autorizarRoles } from "../middlewares/autorizacion.middleware";
import { ROLES } from "../config/constantes";

const router = Router();

router.use(autenticar);

router.get("/cronograma", asignacionAplicacionController.listar);
router.get("/turnos", asignacionAplicacionController.listarTurnos);
router.get("/enfermeros", asignacionAplicacionController.listarEnfermeros);

router.post(
  "/turnos",
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR),
  asignacionAplicacionController.crearTurno
);

router.patch(
  "/turnos/:id",
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR),
  asignacionAplicacionController.actualizarTurno
);

export default router;