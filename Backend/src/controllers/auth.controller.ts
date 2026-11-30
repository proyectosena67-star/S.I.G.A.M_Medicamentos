import { envolver } from "../middlewares/envolver-async";
import { authService } from "../services/auth.service";
import { auditoriaService } from "../services/auditoria.service";
import { obtenerIp, responder } from "../utils/respuestas";

export const authController = {
  iniciarSesion: envolver(async (req, res) => {
    const resultado = await authService.iniciarSesion(req.body, obtenerIp(req));
    responder(res, resultado, 200, "Inicio de sesión exitoso");
  }),

  perfil: envolver(async (req, res) => {
    responder(res, await authService.obtenerPerfil(req.usuario!.id_usuario));
  }),

cambiarPassword: envolver(async (req, res) => {
    console.log("Cuerpo recibido en cambiarPassword:", req.body); // <-- Míralo en la terminal de Node
    
    // Soportamos ambos nombres por si el frontend manda camelCase o snake_case
    const passwordActual = req.body.password_actual || req.body.passwordActual;
    const passwordNueva = req.body.password_nueva || req.body.passwordNueva;

    await authService.cambiarPassword(req.usuario!.id_usuario, {
      password_actual: passwordActual,
      password_nueva: passwordNueva
    });

    await auditoriaService.registrar({
      id_usuario: req.usuario!.id_usuario,
      accion: "CAMBIAR_PASSWORD",
      tabla_afectada: "usuarios",
      registro_id: req.usuario!.id_usuario,
      direccion_ip: obtenerIp(req),
    });
    responder(res, null, 200, "Contraseña actualizada correctamente");
  }),
  restablecerPassword: envolver(async (req, res) => {
    const idUsuario = await authService.restablecerPasswordPorCorreo(req.body.correo, req.body.nuevaPassword);
    
    if (idUsuario) {
      await auditoriaService.registrar({
        id_usuario: idUsuario,
        accion: "RESTABLECER_PASSWORD",
        tabla_afectada: "usuarios",
        registro_id: idUsuario,
        direccion_ip: obtenerIp(req),
      });
    }

    responder(res, null, 200, "Si el correo está registrado, la contraseña ha sido actualizada.");
  }),
};
