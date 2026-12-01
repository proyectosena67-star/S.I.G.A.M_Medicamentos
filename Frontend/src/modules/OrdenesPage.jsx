import { useEffect, useState } from "react";
import Alert from "../components/UI/Alert";
import Button from "../components/UI/Button";
import Input from "../components/UI/Input";
import { ordenService } from "../services/ordenService";
import { useAuth } from "../hooks/useAuth";
import { formatearFecha } from "../utils/formatos";
import OrdenForm from "./OrdenForm";
import api from "../services/api";

export default function OrdenesPage() {
  const { usuario } = useAuth();
  const [ordenes, setOrdenes] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");
  
  const [fechasInicio, setFechasInicio] = useState({});

  const rolStr = String(usuario?.rol || usuario?.role || "").toLowerCase();
  const esMedico = rolStr.includes("medico") || rolStr.includes("médico");

  const cargarDatos = async () => {
    setCargando(true);
    setError("");
    try {
      const datos = await ordenService.listar();
      const listaOrdenes = Array.isArray(datos) ? datos : (datos.datos || datos.ordenes || []);
      setOrdenes(listaOrdenes);
    } catch (fallo) {
      setError(fallo.message || "No se pudieron cargar las órdenes médicas.");
      setOrdenes([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (usuario) {
      cargarDatos();
    }
  }, [usuario]);

  const manejarCambioFecha = (idDetalle, valor) => {
    setFechasInicio((prev) => ({
      ...prev,
      [idDetalle]: valor,
    }));
  };

  const programarCronogramaDetalle = async (idDetalleOrden) => {
    const fechaInicio = fechasInicio[idDetalleOrden];
    if (!fechaInicio) {
      setError("Por favor seleccione una fecha y hora de inicio para programar el tratamiento.");
      return;
    }

    try {
      setError("");
      await api.patch(`/ordenes/detalles/${idDetalleOrden}/iniciar`, { 
        fecha_inicio: fechaInicio 
      });

      setMensajeExito("Cronograma de aplicaciones generado y orden programada con éxito.");
      setTimeout(() => setMensajeExito(""), 4000);
      cargarDatos();
    } catch (err) {
      setError(err.message || "Error al conectar con el servidor para programar.");
    }
  };

  const ordenesFiltradas = ordenes.filter((orden) => {
    if (filtroEstado && String(orden.estado || "").toLowerCase() !== filtroEstado.toLowerCase()) {
      return false;
    }

    const texto = busqueda.toLowerCase().trim();
    if (!texto) return true;
    return [
      orden.paciente_nombres,
      orden.paciente_apellidos,
      orden.paciente_documento,
      orden.medico_nombres,
      orden.estado
    ].some((campo) => String(campo ?? "").toLowerCase().includes(texto));
  });

  const obtenerEstiloEstado = (estado) => {
    const est = String(estado || "").toLowerCase();
    if (est === "programada") {
      return { color: "#047857", backgroundColor: "#d1fae5" };
    }
    if (est === "en_proceso") {
      return { color: "#b45309", backgroundColor: "#fef3c7" };
    }
    if (est === "finalizada") {
      return { color: "#334155", backgroundColor: "#e2e8f0" };
    }
    if (est === "cancelada") {
      return { color: "#b91c1c", backgroundColor: "#fee2e2" };
    }
    return { color: "#0369a1", backgroundColor: "#e0f2fe" }; // activa
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", backgroundColor: "#f1f5f9", padding: "24px", minHeight: "100vh", borderRadius: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#ffffff", padding: "20px 24px", borderRadius: "12px", border: "1px solid #cbd5e1", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
            Historial de Órdenes Médicas
          </h1>
          <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
            {esMedico 
              ? "Visualiza las prescripciones que has generado y crea nuevas órdenes para tus pacientes." 
              : "Vista de supervisión, seguimiento y programación de órdenes médicas."}
          </p>
        </div>

        {esMedico && (
          <Button onClick={() => setModalAbierto(true)}>
            + Crear orden médica
          </Button>
        )}
      </div>

      {mensajeExito && <Alert tono="exito">{mensajeExito}</Alert>}
      {error && <Alert tono="error">{error}</Alert>}

      <div style={{ backgroundColor: "#ffffff", padding: "16px 24px", borderRadius: "12px", border: "1px solid #cbd5e1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "flex-end", flex: 1 }}>
          <div style={{ width: "320px", maxWidth: "100%" }}>
            <Input
              etiqueta="Buscar orden"
              placeholder="Paciente, documento, médico..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
              Filtrar por estado:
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
                outline: "none",
                cursor: "pointer",
                height: "38px"
              }}
            >
              <option value="">Todos los estados</option>
              <option value="activa">Activa</option>
              <option value="programada">Programada</option>
              <option value="en_proceso">En proceso</option>
              <option value="finalizada">Finalizada</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>
          Mostrando {ordenesFiltradas.length} de {ordenes.length} órdenes
        </div>
      </div>

      {cargando ? (
        <div style={{ backgroundColor: "#ffffff", padding: "40px", textAlign: "center", borderRadius: "12px", border: "1px solid #cbd5e1", color: "#94a3b8" }}>
          Cargando órdenes médicas...
        </div>
      ) : ordenesFiltradas.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "20px" }}>
          {ordenesFiltradas.map((orden) => {
            const estiloBadge = obtenerEstiloEstado(orden.estado);
            return (
              <div
                key={orden.id_orden}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "14px"
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                      {orden.paciente_nombres} {orden.paciente_apellidos}
                    </h3>
                    <span style={{ fontSize: "11px", fontWeight: "600", color: estiloBadge.color, backgroundColor: estiloBadge.backgroundColor, padding: "2px 8px", borderRadius: "6px" }}>
                      {orden.estado || "activa"}
                    </span>
                  </div>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
                    Documento: <strong>{orden.paciente_documento}</strong> | Médico: <strong>{orden.medico_nombres} {orden.medico_apellidos}</strong>
                  </p>
                </div>

                {/* MEDICAMENTOS RECETADOS */}
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#334155", borderBottom: "1px solid #e2e8f0", paddingBottom: "4px" }}>
                    Medicamentos Recetados y Tratamiento:
                  </span>

                  {orden.detalles_orden && orden.detalles_orden.length > 0 ? (
                    orden.detalles_orden.map((detalle) => (
                      <div 
                        key={detalle.id_detalle_orden}
                        style={{ backgroundColor: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "600", color: "#0f172a" }}>
                          <span>{detalle.medicamento} ({detalle.nombre_comercial})</span>
                          <span style={{ color: "#0369a1" }}>{detalle.dosis_cantidad} {detalle.dosis_unidad}</span>
                        </div>
                        <div style={{ color: "#475569", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
                          <div>Presentación: <strong>{detalle.presentacion}</strong></div>
                          <div>Vía: <strong>{detalle.via}</strong></div>
                          <div>Frecuencia: Cada <strong>{detalle.frecuencia_horas} horas</strong></div>
                          <div>Total dosis: <strong>{detalle.total_aplicaciones}</strong></div>
                        </div>

                        {detalle.observaciones && (
                          <div style={{ color: "#64748b", fontStyle: "italic", fontSize: "11.5px" }}>
                            Nota: {detalle.observaciones}
                          </div>
                        )}

                        {/* SI YA TIENE FECHA DE INICIO, MOSTRARLA; SI NO, MOSTRAR FORMULARIO DE PROGRAMACIÓN */}
                        {detalle.fecha_inicio ? (
                          <div style={{ marginTop: "4px", padding: "6px 8px", borderRadius: "6px", backgroundColor: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: "11.5px", fontWeight: "600" }}>
                            Inicio programado: {new Date(detalle.fecha_inicio).toLocaleString()}
                          </div>
                        ) : (
                          !esMedico && (
                            <div style={{ marginTop: "6px", paddingTop: "8px", borderTop: "1px dashed #cbd5e1", display: "flex", flexDirection: "column", gap: "6px" }}>
                              <label style={{ fontSize: "11px", fontWeight: "600", color: "#1e293b" }}>
                                Establecer fecha y hora de inicio:
                              </label>
                              <div style={{ display: "flex", gap: "6px" }}>
                                <input
                                  type="datetime-local"
                                  value={fechasInicio[detalle.id_detalle_orden] || ""}
                                  onChange={(e) => manejarCambioFecha(detalle.id_detalle_orden, e.target.value)}
                                  style={{ flex: 1, padding: "5px 8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11.5px", backgroundColor: "#fff" }}
                                />
                                <button
                                  onClick={() => programarCronogramaDetalle(detalle.id_detalle_orden)}
                                  style={{ backgroundColor: "#0284c7", color: "#fff", border: "none", borderRadius: "6px", padding: "5px 10px", fontSize: "11.5px", fontWeight: "600", cursor: "pointer" }}
                                >
                                  Programar
                                </button>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: "12px", color: "#94a3b8", fontStyle: "italic" }}>
                      Sin detalles de medicamentos registrados.
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "8px", borderTop: "1px solid #e2e8f0", fontSize: "11.5px", color: "#64748b" }}>
                  <span>Fecha de creación:</span>
                  <span style={{ fontWeight: "600", color: "#0f172a" }}>{formatearFecha(orden.fecha_creacion)}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ backgroundColor: "#ffffff", padding: "40px", textAlign: "center", borderRadius: "12px", border: "1px solid #cbd5e1", color: "#94a3b8" }}>
          {busqueda || filtroEstado ? "Ninguna orden coincide con los filtros seleccionados." : "No se encontraron órdenes médicas registradas."}
        </div>
      )}

      {modalAbierto && esMedico && (
        <OrdenForm
          onCerrar={() => setModalAbierto(false)}
          onGuardado={() => {
            setModalAbierto(false);
            cargarDatos();
            setMensajeExito("Orden médica registrada con éxito.");
            setTimeout(() => setMensajeExito(""), 4000);
          }}
        />
      )}
    </div>
  );
}