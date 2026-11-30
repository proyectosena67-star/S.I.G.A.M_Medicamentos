import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { CambiarPasswordDto, LoginDto } from "../dtos/auth.dto";
import { ErrorNoAutenticado, ErrorNoEncontrado, ErrorProhibido, ErrorSolicitudInvalida } from "../errors/errores-http";
import { PayloadToken } from "../models/auth.model";
import { usuarioRepository } from "../repositories/usuario.repository";
import { compararPassword, hashearPassword } from "../utils/contrasenas";
import { auditoriaService } from "./auditoria.service";

export const authService = {
  async iniciarSesion(datos: LoginDto, direccionIp: string) {
    const usuario = await usuarioRepository.buscarPorCorreoConPassword(datos.correo);

    // Mismo mensaje si el correo no existe o la contraseña falla: no se revela cuál de los dos fue.
    const passwordValida = usuario ? await compararPassword(datos.password, usuario.password_hash) : false;
    if (!usuario || !passwordValida) throw new ErrorNoAutenticado("Credenciales incorrectas");
    if (!usuario.estado) throw new ErrorProhibido("La cuenta está inactiva. Contacta al administrador");

    const payload: PayloadToken = { id_usuario: usuario.id_usuario };
    const token = jwt.sign(payload, env.jwt.secreto, { expiresIn: env.jwt.expiracion } as SignOptions);

    await auditoriaService.registrar({
      id_usuario: usuario.id_usuario,
      accion: "LOGIN",
      tabla_afectada: "usuarios",
      registro_id: usuario.id_usuario,
      direccion_ip: direccionIp,
    });

    const { password_hash: _omitido, ...usuarioPublico } = usuario;
    // usuarioPublico incluye automáticamente debe_cambiar_password proveniente de la base de datos
    return { token, usuario: usuarioPublico };
  },

async obtenerPerfil(idUsuario: number) {
    const usuario = await usuarioRepository.buscarPorId(idUsuario);
    if (!usuario) throw new ErrorNoEncontrado("Usuario no encontrado");
    
    // Convertimos a any o evitamos la desestructuración estricta si TypeScript se queja del nombre de la propiedad
    const usuarioObj = usuario as any;
    const { password_hash: _omitido, passwordHash: _omitido2, ...usuarioPublico } = usuarioObj;
    return usuarioPublico;
  },

async cambiarPassword(idUsuario: number, datos: CambiarPasswordDto): Promise<void> {
    const hashActual = await usuarioRepository.buscarPasswordHash(idUsuario);
    if (!hashActual || !(await compararPassword(datos.password_actual, hashActual))) {
      throw new ErrorSolicitudInvalida("La contraseña actual es incorrecta");
    }
    if (datos.password_actual === datos.password_nueva) {
      throw new ErrorSolicitudInvalida("La contraseña nueva debe ser diferente a la actual");
    }
    
    // 1. Actualizamos el hash de la contraseña
    await usuarioRepository.actualizarPassword(idUsuario, await hashearPassword(datos.password_nueva));
    
    // 2. Forzamos la actualización de la bandera a false de manera directa en la base de datos
    await usuarioRepository.actualizarDebeCambiarPassword(idUsuario, false);
  },

  async restablecerPasswordPorCorreo(correo: string, nuevaPassword: string): Promise<number | null> {
    const usuario = await usuarioRepository.buscarPorCorreoConPassword(correo);
    if (!usuario) return null;

    const passwordHash = await hashearPassword(nuevaPassword);
    await usuarioRepository.actualizarPassword(usuario.id_usuario, passwordHash);
    await usuarioRepository.actualizar(usuario.id_usuario, { debe_cambiar_password: false });

    return usuario.id_usuario;
  },
};