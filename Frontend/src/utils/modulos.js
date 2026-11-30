export const ROLES = {
  ADMINISTRADOR: "Administrador",
  MEDICO: "Médico",
  ENFERMERO_JEFE: "Enfermero Jefe",
  ENFERMERO: "Enfermero",
  FARMACEUTICO: "Farmacéutico",
};

const { ADMINISTRADOR, MEDICO, ENFERMERO_JEFE, ENFERMERO, FARMACEUTICO } = ROLES;

export const MODULOS = [
  { ruta: "/pacientes", titulo: "Pacientes", roles: ["Administrador", "Médico", "Enfermero Jefe"] },
  { ruta: "/medicamentos", titulo: "Medicamentos", roles: ["Administrador", "Farmacéutico"] },
  { ruta: "/lotes", titulo: "Lotes", roles: ["Administrador", "Farmacéutico"] },
  { ruta: "/usuarios", titulo: "Usuarios", roles: ["Administrador"] },
  { ruta: "/dispensaciones", titulo: "Dispensaciones", roles: ["Administrador", "Farmacéutico"] },
  { ruta: "/ordenes", titulo: "Órdenes Médicas", roles: ["Médico", "Enfermero Jefe"] },
  { ruta: "/cronograma", titulo: "Cronograma de Turnos", roles: ["Administrador", "Enfermero Jefe", "Enfermero"] },
  { ruta: "/aplicaciones", titulo: "Aplicaciones", roles: ["Administrador", "Enfermero Jefe", "Enfermero"] },
];

export function menuParaRol(rol) {
  const secciones = MODULOS.filter((modulo) => modulo.roles.includes(rol)).map((modulo) => ({
    to: modulo.ruta,
    etiqueta: modulo.titulo,
  }));
  return [{ to: "/", etiqueta: "Inicio", end: true }, ...secciones];
}