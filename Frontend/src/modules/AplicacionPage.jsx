import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import Button from "../components/UI/Button";
import Alert from "../components/UI/Alert";
import { Activity, Clock, User, FileText } from "lucide-react";

export default function AplicacionesPage() {
  const { usuario } = useAuth();
  const [aplicaciones, setAplicaciones] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  const esJefeOAdmin = usuario?.rol === "Enfermero Jefe" || usuario?.rol === "Administrador";

  const cargarAplicaciones = async () => {
    try {
      const token = localStorage.getItem("sigam_token");
      const res = await fetch("http://localhost:3000/api/aplicaciones", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setAplicaciones(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Error al cargar las aplicaciones médicas.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarAplicaciones();
  }, []);

  const handleCambiarEstado = async (idAplicacion, nuevoEstado) => {
    try {
      const token = localStorage.getItem("sigam_token");
      const res = await fetch(`http://localhost:3000/api/aplicaciones/${idAplicacion}/estado`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ estado: nuevoEstado, observaciones: "Actualizado por enfermería" })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar el estado");

      alert("¡Estado de aplicación actualizado con éxito!");
      cargarAplicaciones();
    } catch (err) {
      alert(err.message);
    }
  };

  if (cargando) return <p style={{ padding: "24px" }}>Cargando aplicaciones médicas...</p>;

  return (
    <div style={{ padding: "24px", background: "#f8fafc", minHeight: "100vh", borderRadius: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Activity size={28} color="#2C5FAD" />
          <h2 style={{ margin: 0, color: "#1e293b", fontSize: "1.5rem" }}>
            {esJefeOAdmin ? "Supervisión de Aplicaciones Médicas (Todas)" : "Mis Aplicaciones Asignadas"}
          </h2>
        </div>
        {!esJefeOAdmin && (
          <span style={{ fontSize: "12px", background: "#e0f2fe", color: "#0369a1", padding: "6px 14px", borderRadius: "20px", fontWeight: "600" }}>
            Vista Personal (Enfermero)
          </span>
        )}
      </div>

      {error && <Alert tono="error">{error}</Alert>}

      <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
        {aplicaciones.length === 0 ? (
          <p style={{ textAlign: "center", color: "#64748b", padding: "30px" }}>No hay aplicaciones médicas registradas para mostrar.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
            {aplicaciones.map((item) => (
              <div key={item.id_aplicacion} style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontWeight: "700", color: "#2C5FAD", fontSize: "14px" }}>Aplicación #{item.id_aplicacion}</span>
                  <span style={{ 
                    fontSize: "11px", padding: "3px 8px", borderRadius: "10px", fontWeight: "600",
                    background: item.estado === "Completada" ? "#dcfce7" : item.estado === "En Proceso" ? "#e0f2fe" : "#fef9c3",
                    color: item.estado === "Completada" ? "#15803d" : item.estado === "En Proceso" ? "#0369a1" : "#a16207"
                  }}>
                    {item.estado || "Pendiente"}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#475569", marginBottom: "6px" }}>
                  <FileText size={15} color="#64748b" />
                  <span>Paciente: <strong>{item.paciente_nombre || "N/D"}</strong></span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#475569", marginBottom: "6px" }}>
                  <Clock size={15} color="#64748b" />
                  <span>Programada: {item.fecha_hora_programada ? new Date(item.fecha_hora_programada).toLocaleString() : "N/D"}</span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#475569", marginBottom: "14px" }}>
                  <User size={15} color="#64748b" />
                  <span>Asignado a: <strong>{item.enfermero_asignado || "Sin asignar"}</strong></span>
                </div>

                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "12px", display: "flex", gap: "8px" }}>
                  <select 
                    defaultValue={item.estado || "Pendiente"}
                    id={`estado-${item.id_aplicacion}`}
                    style={{ flex: 1, padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En Proceso">En Proceso</option>
                    <option value="Completada">Completada</option>
                    <option value="Cancelada">Cancelada</option>
                  </select>

                  <Button 
                    onClick={() => {
                      const nuevoEstado = document.getElementById(`estado-${item.id_aplicacion}`).value;
                      handleCambiarEstado(item.id_aplicacion, nuevoEstado);
                    }}
                    style={{ fontSize: "12px", padding: "6px 12px", background: "#2C5FAD" }}
                  >
                    Actualizar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}