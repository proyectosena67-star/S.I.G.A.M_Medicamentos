import { Router } from "express";
import { catalogoController } from "../controllers/catalogo.controller";
import { autenticar } from "../middlewares/autenticacion.middleware";

const router = Router();

// Todas las rutas de catálogos requieren autenticación
router.use(autenticar);

router.get("/vias", catalogoController.listarVias);
router.get("/presentaciones", catalogoController.listarPresentaciones);

export default router;