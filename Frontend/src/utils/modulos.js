export const ROLES = {
  ADMINISTRADOR: "Administrador",
  MEDICO: "Médico",
  ENFERMERO_JEFE: "Enfermero Jefe",
  ENFERMERO: "Enfermero",
  FARMACEUTICO: "Farmacéutico",
};

const { ADMINISTRADOR, MEDICO, ENFERMERO_JEFE, ENFERMERO, FARMACEUTICO } = ROLES;

export const MODULOS = [
  { ruta: "/usuarios", titulo: "Usuarios", roles: [ADMINISTRADOR] },
  { ruta: "/pacientes", titulo: "Pacientes", roles: [ADMINISTRADOR, MEDICO] },
  { ruta: "/medicamentos", titulo: "Medicamentos", roles: [ADMINISTRADOR, FARMACEUTICO, ENFERMERO, ENFERMERO_JEFE, MEDICO] }, // Permitir consulta al enfermero
  { ruta: "/lotes", titulo: "Lotes", roles: [ADMINISTRADOR, FARMACEUTICO] },
  { ruta: "/ordenes", titulo: "Órdenes médicas", roles: [MEDICO, ENFERMERO_JEFE] },
  { ruta: "/cronograma", titulo: "Cronograma de Turnos", roles: [ENFERMERO_JEFE] }, // Exclusivo Enfermero Jefe
  { ruta: "/aplicaciones", titulo: "Aplicaciones", roles: [ENFERMERO_JEFE, ENFERMERO] },
  { ruta: "/dispensaciones", titulo: "Dispensaciones", roles: [FARMACEUTICO] }, // Quitada al Enfermero Jefe
  { ruta: "/auditoria", titulo: "Auditoría", roles: [ADMINISTRADOR] },
];

export function menuParaRol(rol) {
  const secciones = MODULOS.filter((modulo) => modulo.roles.includes(rol)).map((modulo) => ({
    to: modulo.ruta,
    etiqueta: modulo.titulo,
  }));
  return [{ to: "/", etiqueta: "Inicio", end: true }, ...secciones];
}