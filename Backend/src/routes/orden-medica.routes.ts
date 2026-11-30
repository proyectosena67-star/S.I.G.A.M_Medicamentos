import { Router } from "express";
import { ROLES } from "../config/constantes";
import { detalleOrdenController } from "../controllers/detalle-orden.controller";
import { ordenMedicaController } from "../controllers/orden-medica.controller";
import { auditarAccion } from "../middlewares/auditoria.middleware";
import { autenticar } from "../middlewares/autenticacion.middleware";
import { autorizarRoles } from "../middlewares/autorizacion.middleware";
import { validarCrearOrden, validarEstadoOrden, validarFiltrosOrden } from "../middlewares/orden-medica.middleware";
import { validarId } from "../middlewares/validar.middleware";
import { ordenMedicaService } from "../services/orden-medica.service";

const router = Router();

// Todas las rutas de órdenes requieren estar autenticado
router.use(autenticar);

router.get("/", validarFiltrosOrden, ordenMedicaController.listar);
router.get("/:id", validarId, ordenMedicaController.obtener);
router.get("/:id/medicamentos", validarId, detalleOrdenController.listarPorOrden);

// Solo el rol de Médico puede crear una orden médica
const soloMedico = autorizarRoles(ROLES.MEDICO);
router.post(
  "/", 
  soloMedico, 
  validarCrearOrden, 
  auditarAccion("CREAR", "orden_medica"), 
  ordenMedicaController.crear
);

router.patch(
  "/:id/estado",
  autorizarRoles(ROLES.MEDICO, ROLES.ADMINISTRADOR),
  ordenMedicaController.cambiarEstado
);

// Ruta para reasignar turno (exclusiva para Enfermera Jefe y Administrador)
router.patch(
  "/:id/reasignar-turno", 
  autenticar, 
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR), 
  async (req, res, next) => {
    try {
      const idOrden = Number(req.params.id);
      const { id_enfermero } = req.body;
      const rolUsuario = req.usuario?.rol || "";
      const resultado = await ordenMedicaService.actualizarTurnoOEnfermeroAsignado(idOrden, id_enfermero, rolUsuario);
      res.json(resultado);
    } catch (error) {
      next(error);
    }
  }
);

export default router;