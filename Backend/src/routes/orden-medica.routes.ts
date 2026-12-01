import { Router } from "express";
import { ROLES } from "../config/constantes";
import { detalleOrdenController } from "../controllers/detalle-orden.controller";
import { ordenMedicaController } from "../controllers/orden-medica.controller";
import { auditarAccion } from "../middlewares/auditoria.middleware";
import { autenticar } from "../middlewares/autenticacion.middleware";
import { autorizarRoles } from "../middlewares/autorizacion.middleware";
import { validarId } from "../middlewares/validar.middleware";

const router = Router();

// Todas las rutas de órdenes requieren autenticación previa
router.use(autenticar);

router.get("/", ordenMedicaController.listar);
router.get("/:id", validarId, ordenMedicaController.obtener);
router.get("/:id/medicamentos", validarId, detalleOrdenController.listarPorOrden);

// Solo el rol de Médico puede crear una orden médica
const soloMedico = autorizarRoles(ROLES.MEDICO);
router.post(
  "/", 
  soloMedico, 
  auditarAccion("CREAR", "orden_medica"), 
  ordenMedicaController.crear
);

// Ruta exclusiva para Enfermero Jefe y Administrador: Asigna fecha_inicio y genera aplicaciones automáticas
router.patch(
  "/detalles/:idDetalle/iniciar",
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR),
  auditarAccion("ACTUALIZAR", "detalle_orden"),
  ordenMedicaController.asignarFechaInicio
);

router.patch(
  "/:id/estado",
  autorizarRoles(ROLES.MEDICO, ROLES.ADMINISTRADOR),
  ordenMedicaController.cambiarEstado
);

export default router;