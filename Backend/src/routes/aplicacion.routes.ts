import { Router } from "express";
import { aplicacionController } from "../controllers/aplicacion.controller";
import { autenticar } from "../middlewares/autenticacion.middleware";

const router = Router();

router.use(autenticar);

router.get("/", aplicacionController.listar);
router.patch("/:id/estado", aplicacionController.cambiarEstado);

export default router;