import { useEffect, useState, useMemo } from "react";
import Alert from "../components/UI/Alert";
import Input from "../components/UI/Input";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";

export default function AplicacionPage() {
  const { usuario } = useAuth();
  const [aplicaciones, setAplicaciones] = useState([]);
  const [enfermeros, setEnfermeros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  // Filtros de búsqueda
  const [busquedaPaciente, setBusquedaPaciente] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  // Control de qué tarjeta de detalle de orden está desplegada y qué dosis están en modo edición
  const [detallesAbiertos, setDetallesAbiertos] = useState({});
  const [asignacionesManuales, setAsignacionesManuales] = useState({});
  const [observacionesLocales, setObservacionesLocales] = useState({});
  const [estadosLocales, setEstadosLocales] = useState({});
  const [editandoDosis, setEditandoDosis] = useState({}); // Controla si una dosis está en modo edición

  const cargarDatos = async () => {
    setCargando(true);
    setError("");
    try {
      const resApps = await api.get("/aplicaciones");
      const listaApps = Array.isArray(resApps) ? resApps : (resApps.datos || resApps.aplicaciones || []);
      setAplicaciones(listaApps);

      const obsIniciales = {};
      const estIniciales = {};
      const editIniciales = {};

      listaApps.forEach((app) => {
        obsIniciales[app.id_aplicacion] = app.observacion || "";
        estIniciales[app.id_aplicacion] = app.estado || "pendiente";
        // Si ya tiene estado diferente de pendiente o tiene observación, por defecto arranca bloqueado (modo lectura) a menos que el usuario pulse Editar
        const yaGestionada = (app.estado && app.estado !== "pendiente") || (app.observacion && app.observacion.trim() !== "");
        editIniciales[app.id_aplicacion] = !yaGestionada;
      });

      setObservacionesLocales(obsIniciales);
      setEstadosLocales(estIniciales);
      setEditandoDosis(editIniciales);

      try {
        const resEnf = await api.get("/aplicaciones/enfermeros");
        const listaEnf = Array.isArray(resEnf) ? resEnf : (resEnf.datos || resEnf.enfermeros || []);
        setEnfermeros(listaEnf);
      } catch (errEnf) {
        setEnfermeros([]);
      }
    } catch (err) {
      setError(err.message || "No se pudieron cargar las aplicaciones médicas.");
      setAplicaciones([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (usuario) {
      cargarDatos();
    }
  }, [usuario]);

  // Agrupar aplicaciones por id_detalle_orden para mostrar una tarjeta por tratamiento
  const gruposTratamiento = useMemo(() => {
    const mapa = new Map();

    aplicaciones.forEach((app) => {
      const key = app.id_detalle_orden;
      if (!mapa.has(key)) {
        mapa.set(key, {
          id_detalle_orden: key,
          paciente_nombres: app.paciente_nombres,
          paciente_apellidos: app.paciente_apellidos,
          paciente_documento: app.paciente_documento,
          medicamento: app.medicamento,
          nombre_comercial: app.nombre_comercial,
          dosis_cantidad: app.dosis_cantidad,
          dosis_unidad: app.dosis_unidad,
          presentacion: app.presentacion,
          via: app.via,
          total_aplicaciones: app.total_aplicaciones,
          dosis: [],
        });
      }
      mapa.get(key).dosis.push(app);
    });

    return Array.from(mapa.values());
  }, [aplicaciones]);

  // Filtrar los grupos por búsqueda de paciente/documento y por estado
  const gruposFiltrados = useMemo(() => {
    const texto = busquedaPaciente.toLowerCase().trim();

    return gruposTratamiento.filter((grupo) => {
      const coincideTexto =
        !texto ||
        [
          grupo.paciente_nombres,
          grupo.paciente_apellidos,
          `${grupo.paciente_nombres} ${grupo.paciente_apellidos}`,
          grupo.paciente_documento,
          grupo.medicamento,
        ].some((campo) => String(campo ?? "").toLowerCase().includes(texto));

      if (!coincideTexto) return false;

      if (filtroEstado === "sin_enfermero") {
        return grupo.dosis.some((d) => !d.enfermero_nombres);
      }
      if (filtroEstado === "pendiente") {
        return grupo.dosis.some((d) => String(d.estado).toLowerCase() === "pendiente");
      }
      if (filtroEstado === "completado") {
        return grupo.dosis.every((d) => String(d.estado).toLowerCase() === "aplicada");
      }

      return true;
    });
  }, [gruposTratamiento, busquedaPaciente, filtroEstado]);

  const toggleDetalle = (idDetalle) => {
    setDetallesAbiertos((prev) => ({
      ...prev,
      [idDetalle]: !prev[idDetalle],
    }));
  };

  const manejarCambioEnfermero = (idAplicacion, idEnfermero) => {
    setAsignacionesManuales((prev) => ({
      ...prev,
      [idAplicacion]: idEnfermero,
    }));
  };

  const guardarAsignacionManual = async (idAplicacion) => {
    const idEnfermero = asignacionesManuales[idAplicacion];
    if (!idEnfermero) {
      setError("Por favor seleccione un enfermero para realizar la asignación manual.");
      return;
    }

    try {
      setError("");
      await api.post(`/aplicaciones/${idAplicacion}/asignar`, { id_enfermero: Number(idEnfermero) });
      setMensajeExito("Enfermero asignado correctamente a la aplicación.");
      setTimeout(() => setMensajeExito(""), 3500);
      cargarDatos();
    } catch (err) {
      setError(err.message || "Error al realizar la asignación manual.");
    }
  };

  const guardarEstadoYObservacion = async (idAplicacion) => {
    try {
      setError("");
      const nuevoEstado = estadosLocales[idAplicacion] || "pendiente";
      const observacionActual = observacionesLocales[idAplicacion] || "";

      await api.patch(`/aplicaciones/${idAplicacion}/estado`, { 
        estado: nuevoEstado,
        observacion: observacionActual 
      });

      setMensajeExito(`Dosis actualizada correctamente.`);
      setTimeout(() => setMensajeExito(""), 3000);

      // Bloquear de nuevo tras guardar con éxito
      setEditandoDosis((prev) => ({
        ...prev,
        [idAplicacion]: false
      }));

      cargarDatos();
    } catch (err) {
      setError(err.message || "Error al actualizar la aplicación.");
    }
  };

  const alternarEdicion = (idAplicacion) => {
    setEditandoDosis((prev) => ({
      ...prev,
      [idAplicacion]: !prev[idAplicacion]
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", backgroundColor: "#f1f5f9", padding: "24px", minHeight: "100vh", borderRadius: "16px" }}>
      {/* ENCABEZADO */}
      <div style={{ backgroundColor: "#ffffff", padding: "20px 24px", borderRadius: "12px", border: "1px solid #cbd5e1", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
        <h1 style={{ fontSize: "22px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
          Supervisión y Gestión de Aplicaciones Médicas
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
          Selecciona un tratamiento para desplegar su cronograma de dosis, asignar personal de enfermería o registrar aplicaciones.
        </p>
      </div>

      {mensajeExito && <Alert tono="exito">{mensajeExito}</Alert>}
      {error && <Alert tono="error">{error}</Alert>}

      {/* BARRA DE BÚSQUEDA Y FILTROS */}
      <div style={{ backgroundColor: "#ffffff", padding: "16px 24px", borderRadius: "12px", border: "1px solid #cbd5e1", display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "flex-end", flex: 1 }}>
          <div style={{ width: "320px", maxWidth: "100%" }}>
            <Input
              etiqueta="Buscar paciente o medicamento"
              placeholder="Nombre, apellido, documento..."
              value={busquedaPaciente}
              onChange={(e) => setBusquedaPaciente(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
              Filtrar tratamientos:
            </label>
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                backgroundColor: "#fff",
                color: "#0f172a",
                height: "38px",
                cursor: "pointer"
              }}
            >
              <option value="">Todos los tratamientos</option>
              <option value="sin_enfermero">Con dosis sin enfermero</option>
              <option value="pendiente">Con dosis pendientes</option>
              <option value="completado">Tratamientos completados</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>
          {gruposFiltrados.length} tratamientos encontrados
        </div>
      </div>

      {/* LISTADO DE TARJETAS AGRUPADAS POR DETALLE DE ORDEN */}
      {cargando ? (
        <div style={{ backgroundColor: "#ffffff", padding: "40px", textAlign: "center", borderRadius: "12px", border: "1px solid #cbd5e1", color: "#94a3b8" }}>
          Cargando tratamientos y aplicaciones...
        </div>
      ) : gruposFiltrados.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {gruposFiltrados.map((grupo) => {
            const estaAbierto = !!detallesAbiertos[grupo.id_detalle_orden];
            const aplicadasCount = grupo.dosis.filter((d) => String(d.estado).toLowerCase() === "aplicada").length;
            const sinAsignarCount = grupo.dosis.filter((d) => !d.enfermero_nombres).length;
            const totalDosis = grupo.total_aplicaciones || grupo.dosis.length;

            return (
              <div
                key={grupo.id_detalle_orden}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: estaAbierto ? "1.5px solid #818cf8" : "1px solid #cbd5e1",
                  boxShadow: "0 2px 6px rgba(15, 23, 42, 0.04)",
                  overflow: "hidden",
                  transition: "all 0.2s ease"
                }}
              >
                {/* CABECERA INTERACTIVA */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleDetalle(grupo.id_detalle_orden)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleDetalle(grupo.id_detalle_orden);
                    }
                  }}
                  style={{
                    padding: "18px 24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    cursor: "pointer",
                    backgroundColor: estaAbierto ? "#f8fafc" : "#ffffff"
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                        {grupo.paciente_nombres} {grupo.paciente_apellidos}
                      </h3>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        Doc: <strong>{grupo.paciente_documento}</strong>
                      </span>
                    </div>

                    <div style={{ fontSize: "13px", color: "#334155" }}>
                      <strong>{grupo.medicamento}</strong> ({grupo.nombre_comercial}) — {grupo.dosis_cantidad} {grupo.dosis_unidad} ({grupo.presentacion}, Vía {grupo.via})
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    {sinAsignarCount > 0 && (
                      <span style={{ fontSize: "11px", fontWeight: "600", padding: "4px 10px", borderRadius: "999px", backgroundColor: "#fef3c7", color: "#b45309" }}>
                        {sinAsignarCount} sin enfermero
                      </span>
                    )}

                    <span style={{ fontSize: "11.5px", fontWeight: "700", padding: "4px 10px", borderRadius: "999px", backgroundColor: "#e0e7ff", color: "#3730a3" }}>
                      Progreso: {aplicadasCount} / {totalDosis} dosis
                    </span>

                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        padding: "6px 14px",
                        borderRadius: "8px",
                        backgroundColor: estaAbierto ? "#4f46e5" : "#f1f5f9",
                        color: estaAbierto ? "#ffffff" : "#0f172a",
                        border: "1px solid #cbd5e1"
                      }}
                    >
                      {estaAbierto ? "Ocultar dosis ▲" : "Ver aplicaciones ▼"}
                    </span>
                  </div>
                </div>

                {/* CONTENIDO DESPLEGABLE: DOSIS */}
                {estaAbierto && (
                  <div style={{ padding: "20px 24px", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "14px" }}>
                    {grupo.dosis.map((app, idx) => {
                      const estadoApp = String(app.estado || "pendiente").toLowerCase();
                      const sinEnfermero = !app.enfermero_nombres;
                      const numDosis = app.numero_dosis || idx + 1;
                      const estaEnEdicion = !!editandoDosis[app.id_aplicacion];

                      return (
                        <div
                          key={app.id_aplicacion}
                          style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "10px",
                            border: "1px solid #cbd5e1",
                            padding: "14px 16px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: "12px"
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#3730a3", backgroundColor: "#e0e7ff", padding: "3px 8px", borderRadius: "6px" }}>
                              Aplicación {numDosis} de {totalDosis}
                            </span>

                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <span style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: sinEnfermero ? "#fef3c7" : "#e0e7ff",
                                color: sinEnfermero ? "#b45309" : "#3730a3"
                              }}>
                                {sinEnfermero ? "Sin asignar" : "Asignado"}
                              </span>

                              <span style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                backgroundColor: estadoApp === "aplicada" ? "#d1fae5" : estadoApp === "cancelada" ? "#fee2e2" : "#f1f5f9",
                                color: estadoApp === "aplicada" ? "#047857" : estadoApp === "cancelada" ? "#b91c1c" : "#334155"
                              }}>
                                {app.estado}
                              </span>
                            </div>
                          </div>

                          <div style={{ fontSize: "12px", color: "#334155", display: "flex", flexDirection: "column", gap: "3px" }}>
                            <div>Programada: <strong>{new Date(app.fecha_hora_programada).toLocaleString()}</strong></div>
                            {app.fecha_hora_aplicacion && (
                              <div style={{ color: "#047857" }}>
                                Aplicada el: <strong>{new Date(app.fecha_hora_aplicacion).toLocaleString()}</strong>
                              </div>
                            )}
                          </div>

                          {/* ENFERMERO A CARGO O ASIGNACIÓN MANUAL */}
                          <div style={{ paddingTop: "6px", borderTop: "1px solid #f1f5f9", display: "flex", flexDirection: "column", gap: "6px" }}>
                            <span style={{ fontSize: "11.5px", fontWeight: "600", color: sinEnfermero ? "#b45309" : "#334155" }}>
                              Enfermero: {app.enfermero_nombres ? `${app.enfermero_nombres} ${app.enfermero_apellidos}` : "Sin enfermero en turno"}
                            </span>

                            {sinEnfermero && (
                              <div style={{ display: "flex", gap: "6px" }}>
                                <select
                                  value={asignacionesManuales[app.id_aplicacion] || ""}
                                  onChange={(e) => manejarCambioEnfermero(app.id_aplicacion, e.target.value)}
                                  style={{ flex: 1, padding: "5px 8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11.5px", backgroundColor: "#fff" }}
                                >
                                  <option value="">Seleccionar enfermero...</option>
                                  {enfermeros.map((enf) => (
                                    <option key={enf.id_usuario} value={enf.id_usuario}>
                                      {enf.nombres} {enf.apellidos}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  onClick={() => guardarAsignacionManual(app.id_aplicacion)}
                                  style={{ backgroundColor: "#0284c7", color: "#fff", border: "none", borderRadius: "6px", padding: "5px 10px", fontSize: "11.5px", fontWeight: "600", cursor: "pointer" }}
                                >
                                  Asignar
                                </button>
                              </div>
                            )}
                          </div>

                          {/* CAMPO DE OBSERVACIÓN */}
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>
                              Observación:
                            </label>
                            <textarea
                              rows={2}
                              disabled={!estaEnEdicion}
                              value={observacionesLocales[app.id_aplicacion] ?? ""}
                              onChange={(e) => setObservacionesLocales({
                                ...observacionesLocales,
                                [app.id_aplicacion]: e.target.value
                              })}
                              placeholder="Escribe alguna observación o novedad..."
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                fontSize: "11.5px",
                                resize: "vertical",
                                fontFamily: "inherit",
                                backgroundColor: estaEnEdicion ? "#ffffff" : "#f8fafc",
                                color: estaEnEdicion ? "#0f172a" : "#475569",
                                cursor: estaEnEdicion ? "text" : "default"
                              }}
                            />
                          </div>

                          {/* SELECTOR DE ESTADO Y BOTÓN DINÁMICO (EDITAR / GUARDAR) */}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "8px", borderTop: "1px dashed #cbd5e1", gap: "8px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1 }}>
                              <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Estado:</span>
                              <select
                                disabled={!estaEnEdicion}
                                value={estadosLocales[app.id_aplicacion] || app.estado}
                                onChange={(e) => setEstadosLocales({
                                  ...estadosLocales,
                                  [app.id_aplicacion]: e.target.value
                                })}
                                style={{ 
                                  flex: 1, 
                                  padding: "5px 6px", 
                                  borderRadius: "6px", 
                                  border: "1px solid #cbd5e1", 
                                  fontSize: "11.5px", 
                                  backgroundColor: estaEnEdicion ? "#fff" : "#f8fafc",
                                  color: estaEnEdicion ? "#0f172a" : "#475569",
                                  cursor: estaEnEdicion ? "pointer" : "default" 
                                }}
                              >
                                <option value="pendiente">Pendiente</option>
                                <option value="aplicada">Aplicada</option>
                                <option value="cancelada">Cancelada</option>
                              </select>
                            </div>

                            {estaEnEdicion ? (
                              <button
                                onClick={() => guardarEstadoYObservacion(app.id_aplicacion)}
                                style={{ backgroundColor: "#4f46e5", color: "#fff", border: "none", borderRadius: "6px", padding: "6px 12px", fontSize: "11.5px", fontWeight: "600", cursor: "pointer", whiteSpace: "nowrap" }}
                              >
                                Guardar
                              </button>
                            ) : (
                              <button
                                onClick={() => alternarEdicion(app.id_aplicacion)}
                                style={{ backgroundColor: "#0284c7", color: "#fff", border: "none", borderRadius: "6px", padding: "6px 12px", fontSize: "11.5px", fontWeight: "600", cursor: "pointer", whiteSpace: "nowrap" }}
                              >
                                Editar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ backgroundColor: "#ffffff", padding: "40px", textAlign: "center", borderRadius: "12px", border: "1px solid #cbd5e1", color: "#94a3b8" }}>
          {busquedaPaciente || filtroEstado
            ? "No se encontraron tratamientos que coincidan con el filtro."
            : "No hay aplicaciones médicas registradas en el sistema."}
        </div>
      )}
    </div>
  );
}