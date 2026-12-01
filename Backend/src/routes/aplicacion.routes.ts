import { Router } from "express";
import { aplicacionController } from "../controllers/aplicacion.controller";
import { autenticar } from "../middlewares/autenticacion.middleware";
import { autorizarRoles } from "../middlewares/autorizacion.middleware";
import { ROLES } from "../config/constantes";
import { pool } from "../data/base-datos";

const router = Router();

// Aplicar middleware de autenticación a todas las rutas de aplicaciones
router.use(autenticar);

/**
 * Endpoint ligero para listar el personal de enfermería disponible para asignación manual.
 * Accesible por Administrador y Enfermero Jefe.
 */
router.get(
  "/enfermeros",
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR, ROLES.ENFERMERO),
  async (req, res, next) => {
    try {
      const query = `
        SELECT u.id_usuario, u.nombres, u.apellidos, u.correo, r.nombre AS rol 
        FROM usuarios u
        JOIN roles r ON u.id_rol = r.id_rol
        WHERE LOWER(r.nombre) LIKE '%enfermero%' 
          AND LOWER(r.nombre) NOT LIKE '%jefe%';
      `;
      const { rows } = await pool.query(query);
      res.json({ ok: true, datos: rows });
    } catch (error) {
      next(error);
    }
  }
);

// Listar todas las aplicaciones médicas
router.get("/", aplicacionController.listar);

// Actualizar estado de una aplicación específica
router.patch("/:id/estado", aplicacionController.cambiarEstado);

// Asignar manualmente un enfermero a una aplicación (Accesible por Enfermero Jefe y Administrador)
router.post(
  "/:id/asignar",
  autorizarRoles(ROLES.ENFERMERO_JEFE, ROLES.ADMINISTRADOR),
  aplicacionController.asignarEnfermeroManual
);

export default router;