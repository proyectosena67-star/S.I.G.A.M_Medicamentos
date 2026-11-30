import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import Button from "../components/UI/Button";
import Alert from "../components/UI/Alert";
import { Calendar, Clock, User, PlusCircle, Edit3, Search } from "lucide-react";

export default function CronogramaPage() {
  const { usuario } = useAuth();
  const [cronograma, setCronograma] = useState([]);
  const [enfermeros, setEnfermeros] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  // Estado para la barra de búsqueda por nombre
  const [filtroNombre, setFiltroNombre] = useState("");

  // Estado para controlar qué turno se está editando
  const [turnoEditando, setTurnoEditando] = useState(null);
  const [datosEditados, setDatosEditados] = useState({ id_enfermero: "", fecha: "", hora_inicio: "", hora_fin: "" });

  // Formulario para registrar nuevo turno
  const [nuevoTurno, setNuevoTurno] = useState({
    id_enfermero: "",
    fecha: "",
    hora_inicio: "06:00",
    hora_fin: "14:00"
  });

  const esJefeOAdmin = usuario?.rol === "Enfermero Jefe" || usuario?.rol === "Administrador";

  const cargarDatos = async () => {
    try {
      const token = localStorage.getItem("sigam_token");
      const headers = { Authorization: `Bearer ${token}` };

      const [resCronograma, resEnfermeros] = await Promise.all([
        fetch("http://localhost:3000/api/asignaciones/cronograma", { headers }),
        fetch("http://localhost:3000/api/asignaciones/enfermeros", { headers })
      ]);

      const dataCronograma = await resCronograma.json();
      const dataEnfermeros = await resEnfermeros.json();

      setCronograma(Array.isArray(dataCronograma) ? dataCronograma : []);
      setEnfermeros(Array.isArray(dataEnfermeros) ? dataEnfermeros : []);
    } catch (err) {
      setError("Error al cargar los datos del cronograma.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleCrearTurno = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("sigam_token");
      const res = await fetch("http://localhost:3000/api/asignaciones/turnos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(nuevoTurno)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear el turno");

      alert("¡Turno registrado exitosamente!");
      setNuevoTurno({ id_enfermero: "", fecha: "", hora_inicio: "06:00", hora_fin: "14:00" });
      cargarDatos();
    } catch (err) {
      alert(err.message);
    }
  };

  const iniciarEdicion = (item) => {
    setTurnoEditando(item.id_turno);
    setDatosEditados({
      id_enfermero: item.id_usuario || "",
      fecha: item.fecha ? item.fecha.split('T')[0] : "",
      hora_inicio: item.hora_inicio || "",
      hora_fin: item.hora_fin || ""
    });
  };

  const handleGuardarEdicion = async (idTurno) => {
    try {
      const token = localStorage.getItem("sigam_token");
      const res = await fetch(`http://localhost:3000/api/asignaciones/turnos/${idTurno}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datosEditados)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar el turno");

      alert("¡Turno actualizado con éxito!");
      setTurnoEditando(null);
      cargarDatos();
    } catch (err) {
      alert(err.message);
    }
  };

  // Filtrar los turnos según lo que escriban en la barra de búsqueda
  const cronogramaFiltrado = cronograma.filter(item => {
    const nombreEnfermero = (item.enfermero_asignado || "").toLowerCase();
    return nombreEnfermero.includes(filtroNombre.toLowerCase());
  });

  if (cargando) return <p style={{ padding: "24px" }}>Cargando calendario de turnos...</p>;

  return (
    <div style={{ padding: "24px", background: "#f8fafc", minHeight: "100vh", borderRadius: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Calendar size={28} color="#2C5FAD" />
          <h2 style={{ margin: 0, color: "#1e293b", fontSize: "1.5rem" }}>Cronograma y Turnos de Enfermería</h2>
        </div>
        {!esJefeOAdmin && (
          <span style={{ fontSize: "12px", background: "#e0f2fe", color: "#0369a1", padding: "6px 14px", borderRadius: "20px", fontWeight: "600" }}>
            Modo Visualización (Enfermería)
          </span>
        )}
      </div>

      {error && <Alert tono="error">{error}</Alert>}

      {/* FORMULARIO SUPERIOR: REGISTRAR NUEVO TURNO (Solo Jefe/Admin) */}
      {esJefeOAdmin && (
        <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", marginBottom: "24px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
          <h3 style={{ margin: "0 0 14px 0", fontSize: "1.1rem", color: "#334155", display: "flex", alignItems: "center", gap: "8px" }}>
            <PlusCircle size={20} color="#2C5FAD" /> Registrar y Asignar Nuevo Turno
          </h3>
          <form onSubmit={handleCrearTurno} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", alignItems: "end" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Enfermero Asignado</label>
              <select 
                value={nuevoTurno.id_enfermero} 
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, id_enfermero: e.target.value })}
                required
                style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              >
                <option value="">Seleccione enfermero...</option>
                {enfermeros.map(enf => (
                  <option key={enf.id_usuario} value={enf.id_usuario}>{enf.nombres} {enf.apellidos}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Fecha del Turno</label>
              <input 
                type="date" 
                value={nuevoTurno.fecha} 
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, fecha: e.target.value })}
                required
                style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Hora Inicio</label>
              <input 
                type="time" 
                value={nuevoTurno.hora_inicio} 
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, hora_inicio: e.target.value })}
                required
                style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Hora Fin</label>
              <input 
                type="time" 
                value={nuevoTurno.hora_fin} 
                onChange={(e) => setNuevoTurno({ ...nuevoTurno, hora_fin: e.target.value })}
                required
                style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <Button type="submit">Guardar Turno</Button>
          </form>
        </div>
      )}

      {/* PARTE INFERIOR: CALENDARIO CON BARRA DE BÚSQUEDA */}
      <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
          <h3 style={{ margin: 0, fontSize: "1.1rem", color: "#334155", display: "flex", alignItems: "center", gap: "8px" }}>
            <Calendar size={20} color="#2C5FAD" /> Calendario de Turnos Programados
          </h3>

          {/* Barra de búsqueda por nombre de enfermero */}
          <div style={{ position: "relative", minWidth: "260px" }}>
            <Search size={16} color="#64748b" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
            <input 
              type="text"
              placeholder="Buscar por nombre de enfermero..."
              value={filtroNombre}
              onChange={(e) => setFiltroNombre(e.target.value)}
              style={{ width: "100%", padding: "8px 8px 8px 34px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px", outline: "none" }}
            />
          </div>
        </div>
        
        {cronogramaFiltrado.length === 0 ? (
          <p style={{ textAlign: "center", color: "#64748b", padding: "30px" }}>No se encontraron turnos con ese nombre en el calendario.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
            {cronogramaFiltrado.map((item) => {
              const estaEditando = turnoEditando === item.id_turno;

              return (
                <div key={item.id_turno} style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px", background: "#ffffff", boxShadow: "0 2px 4px rgba(0,0,0,0.02)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    {/* Cabecera de la tarjeta */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "8px" }}>
                      <span style={{ fontWeight: "700", color: "#2C5FAD", fontSize: "14px", display: "flex", alignItems: "center", gap: "5px" }}>
                        <Calendar size={14} /> {item.fecha ? item.fecha.split('T')[0] : "Sin fecha"}
                      </span>
                      <span style={{ fontSize: "11px", padding: "3px 8px", borderRadius: "10px", background: "#dcfce7", color: "#15803d", fontWeight: "600" }}>
                        {item.estado || "Asignado"}
                      </span>
                    </div>

                    {/* Contenido / Modo Edición */}
                    {estaEditando ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "12px" }}>
                        <div>
                          <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Enfermero:</label>
                          <select 
                            value={datosEditados.id_enfermero}
                            onChange={(e) => setDatosEditados({ ...datosEditados, id_enfermero: e.target.value })}
                            style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                          >
                            <option value="">Seleccione...</option>
                            {enfermeros.map(enf => (
                              <option key={enf.id_usuario} value={enf.id_usuario}>{enf.nombres} {enf.apellidos}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Fecha:</label>
                          <input 
                            type="date" 
                            value={datosEditados.fecha}
                            onChange={(e) => setDatosEditados({ ...datosEditados, fecha: e.target.value })}
                            style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                          />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Inicio:</label>
                            <input 
                              type="time" 
                              value={datosEditados.hora_inicio}
                              onChange={(e) => setDatosEditados({ ...datosEditados, hora_inicio: e.target.value })}
                              style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Fin:</label>
                            <input 
                              type="time" 
                              value={datosEditados.hora_fin}
                              onChange={(e) => setDatosEditados({ ...datosEditados, hora_fin: e.target.value })}
                              style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#475569" }}>
                          <Clock size={15} color="#64748b" />
                          <span>Horario: <strong>{item.hora_inicio} - {item.hora_fin}</strong></span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#475569" }}>
                          <User size={15} color="#64748b" />
                          <span>Asignado a: <strong>{item.enfermero_asignado || "Sin asignar"}</strong></span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Botón de Editar / Guardar (Solo visible para Jefe/Admin) */}
                  {esJefeOAdmin && (
                    <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "10px" }}>
                      {estaEditando ? (
                        <div style={{ display: "flex", gap: "8px" }}>
                          <Button 
                            onClick={() => handleGuardarEdicion(item.id_turno)}
                            style={{ fontSize: "12px", padding: "6px", flex: 1, background: "#15803d" }}
                          >
                            Guardar
                          </Button>
                          <Button 
                            onClick={() => setTurnoEditando(null)}
                            style={{ fontSize: "12px", padding: "6px", background: "#64748b" }}
                          >
                            Cancelar
                          </Button>
                        </div>
                      ) : (
                        <Button 
                          onClick={() => iniciarEdicion(item)}
                          style={{ fontSize: "12px", padding: "6px", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "#2C5FAD" }}
                        >
                          <Edit3 size={14} /> Editar Turno
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}