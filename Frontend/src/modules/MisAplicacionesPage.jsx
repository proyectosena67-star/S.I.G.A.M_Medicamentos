import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import Alert from "../components/UI/Alert";

export default function MisAplicacionesPage() {
  const { usuario } = useAuth();
  const [aplicaciones, setAplicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarMisAplicaciones() {
      try {
        // Llamada al servicio que consulta las aplicaciones asignadas al id_usuario actual
        // const data = await aplicacionService.listarPorEnfermero(usuario.id_usuario);
        // setAplicaciones(data);
      } catch (err) {
        console.error(err);
      } finally {
        setCargando(false);
      }
    }
    if (usuario) cargarMisAplicaciones();
  }, [usuario]);

  return (
    <div style={{ padding: "24px", maxWidth: "1100px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ fontSize: "1.8rem", color: "#0f172a", margin: 0 }}>Mis Aplicaciones Asignadas</h1>
        <p style={{ color: "#64748b", fontSize: "0.95rem" }}>Consulte su horario, paciente, medicamento y registre la administración de dosis.</p>
      </div>

      {cargando ? (
        <p>Cargando aplicaciones...</p>
      ) : aplicaciones.length === 0 ? (
        <div style={{ backgroundColor: "#ffffff", padding: "30px", borderRadius: "12px", border: "1px solid #cbd5e1", textAlign: "center", color: "#64748b" }}>
          No tiene aplicaciones programadas ni asignadas para su turno actual.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
          {/* Listado de aplicaciones del enfermero */}
        </div>
      )}
    </div>
  );
}