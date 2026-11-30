import { useState, useEffect } from "react";
import Button from "../components/UI/Button";
import Input from "../components/UI/Input";
import Alert from "../components/UI/Alert";

export default function ProgramacionEnfermeroJefePage() {
  const [detallesPendientes, setDetallesPendientes] = useState([]);
  const [fechaInicioSeleccionada, setFechaInicioSeleccionada] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  // Aquí consumirías tu servicio para listar detalles sin fecha_inicio
  useEffect(() => {
    async function cargarPendientes() {
      try {
        // Simulación o llamada al endpoint de órdenes con detalles pendientes
        // const datos = await ordenService.listarPendientesProgramacion();
        // setDetallesPendientes(datos);
      } catch (err) {
        setError("No se pudieron cargar las órdenes pendientes.");
      }
    }
    cargarPendientes();
  }, []);

  const manejarProgramacion = async (idDetalle) => {
    const fechaHora = fechaInicioSeleccionada[idDetalle];
    if (!fechaHora) {
      setError("Por favor, seleccione una fecha y hora de inicio.");
      return;
    }

    setCargando(true);
    setError("");
    try {
      // Llamada al endpoint del backend para programar
      // await programacionService.programar(idDetalle, fechaHora);
      setMensaje("Medicamento programado y aplicaciones asignadas automáticamente con éxito.");
      // Recargar lista...
    } catch (err) {
      setError(err.message || "Error al programar el medicamento.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1100px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ fontSize: "1.8rem", color: "#0f172a", margin: 0 }}>Programación de Medicamentos (Enfermero Jefe)</h1>
        <p style={{ color: "#64748b", fontSize: "0.95rem" }}>Establezca la hora de inicio de cada prescripción para que el sistema genere el cronograma y asigne turnos automáticamente.</p>
      </div>

      {mensaje && <Alert tono="exito">{mensaje}</Alert>}
      {error && <Alert tono="error">{error}</Alert>}

      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", padding: "20px", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
        <h3 style={{ marginTop: 0, color: "#1e293b" }}>Prescripciones Pendientes de Programar</h3>
        
        {/* Tabla o tarjetas de detalles pendientes */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
          <div style={{ padding: "16px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h4 style={{ margin: "0 0 4px 0", color: "#0f172a" }}>Paciente: Juan Pérez - Paracetamol 500mg</h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                Frecuencia: Cada 8 horas | Total aplicaciones: 3 | Vía: Oral
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", marginBottom: "2px" }}>Fecha y Hora de Inicio:</label>
                <input 
                  type="datetime-local" 
                  onChange={(e) => setFechaInicioSeleccionada({ ...fechaInicioSeleccionada, [1]: e.target.value })}
                  style={{ padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.85rem" }}
                />
              </div>
              <Button onClick={() => manejarProgramacion(1)} cargando={cargando} tamano="sm">
                Programar y Asignar Turnos
              </Button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}