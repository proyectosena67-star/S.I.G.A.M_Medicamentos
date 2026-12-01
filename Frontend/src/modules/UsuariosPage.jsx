import { useState, useEffect } from "react";
import Button from "../components/UI/Button";
import Input from "../components/UI/Input";
import Alert from "../components/UI/Alert";
import { useAuth } from "../hooks/useAuth";
import { usuarioService } from "../services/usuarioService";
import { 
  Users, 
  UserPlus, 
  Edit3, 
  Power, 
  CheckCircle 
} from "lucide-react";

export default function UsuariosPage() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === "Administrador";

  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  // Estados del Modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [passwordCreada, setPasswordCreada] = useState("");

  const [form, setForm] = useState({
    id_rol: 1,
    tipo_documento: "CC",
    documento: "",
    nombres: "",
    apellidos: "",
    correo: "",
    telefono: "",
    especialidad: ""
  });

  const cargarUsuarios = async () => {
    if (!esAdmin) return;
    setCargando(true);
    setError("");
    try {
      const data = await usuarioService.listar();
      setUsuarios(data);
    } catch (err) {
      setError(err.message || "Error al listar usuarios");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, [esAdmin]);

  if (!esAdmin) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <Alert tono="error">Acceso denegado. Este módulo es exclusivo para el Administrador del Sistema.</Alert>
      </div>
    );
  }

  const usuariosFiltrados = usuarios.filter((u) => {
    const texto = busqueda.toLowerCase();
    return (
      u.nombres?.toLowerCase().includes(texto) ||
      u.apellidos?.toLowerCase().includes(texto) ||
      u.correo?.toLowerCase().includes(texto) ||
      u.documento?.toLowerCase().includes(texto)
    );
  });

  const abrirCrear = () => {
    setModoEdicion(false);
    setUsuarioSeleccionado(null);
    setForm({
      id_rol: 1,
      tipo_documento: "CC",
      documento: "",
      nombres: "",
      apellidos: "",
      correo: "",
      telefono: "",
      especialidad: ""
    });
    setPasswordCreada("");
    setModalAbierto(true);
  };

  const abrirEditar = (usu) => {
    setModoEdicion(true);
    setUsuarioSeleccionado(usu);
    setForm({
      id_rol: usu.id_rol,
      tipo_documento: usu.tipo_documento,
      documento: usu.documento,
      nombres: usu.nombres,
      apellidos: usu.apellidos,
      correo: usu.correo,
      telefono: usu.telefono || "",
      especialidad: usu.especialidad || ""
    });
    setPasswordCreada("");
    setModalAbierto(true);
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");

  const correoLimpio = form.correo?.trim() || "";
  const telefonoLimpio = form.telefono?.trim() || "";
  const especialidadLimpia = form.especialidad?.trim() || "";

  if (!correoLimpio) {
    setError("El correo electrónico es obligatorio.");
    return;
  }

  if (!telefonoLimpio) {
    setError("El teléfono es obligatorio.");
    return;
  }

  if (telefonoLimpio.length < 7) {
    setError("El teléfono debe tener al menos 7 dígitos.");
    return;
  }

  if (!especialidadLimpia) {
    setError("La especialidad es obligatoria.");
    return;
  }

  const payload = {
    ...form,
    id_rol: Number(form.id_rol),
    nombres: form.nombres?.trim(),
    apellidos: form.apellidos?.trim(),
    documento: form.documento?.trim(),
    correo: correoLimpio,
    telefono: telefonoLimpio,
    especialidad: especialidadLimpia,
  };

  try {
    if (modoEdicion) {
      await usuarioService.actualizar(usuarioSeleccionado.id_usuario, payload);
      setMensajeExito("Usuario actualizado correctamente.");
      setModalAbierto(false);
      cargarUsuarios();
    } else {
      const respuesta = await usuarioService.crear(payload);
      const passwordGenerada = respuesta.data?.passwordTemporal || respuesta.passwordTemporal;

      if (passwordGenerada) {
        setPasswordCreada(passwordGenerada);
        setMensajeExito("¡Usuario creado con éxito!");
      } else {
        setError("El usuario se creó, pero no se pudo capturar la contraseña temporal.");
      }

      cargarUsuarios();
    }
  } catch (err) {
    console.error("Error al enviar formulario:", err);
    setError(err.message || "Error al procesar la solicitud");
  }
};

  const cambiarEstadoUsuario = async (id, estadoActual) => {
    if (!window.confirm(`¿Estás seguro de ${estadoActual ? "desactivar" : "activar"} este usuario?`)) return;
    
    try {
      await usuarioService.cambiarEstado(id, !estadoActual);
      cargarUsuarios();
      setMensajeExito("Estado del usuario actualizado con éxito.");
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      setError(err.message || "Error al cambiar el estado");
    }
  };

  return (
    <div style={{ padding: "32px", maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
      
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#ffffff", padding: "20px 24px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
            Gestión de Usuarios (Administrador)
          </h1>
          <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
            Administración de cuentas, roles y credenciales del personal médico y administrativo.
          </p>
        </div>
        <Button onClick={abrirCrear} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <UserPlus size={18} /> Nuevo Usuario
        </Button>
      </div>

      {mensajeExito && <Alert tono="exito">{mensajeExito}</Alert>}
      {error && <Alert tono="error">{error}</Alert>}

      <div style={{ backgroundColor: "#ffffff", padding: "16px 24px", borderRadius: "12px", border: "1px solid #cbd5e1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ width: "350px" }}>
          <Input
            etiqueta="Buscar usuario"
            placeholder="Nombre, correo o documento..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>
          Total registros: {usuariosFiltrados.length}
        </span>
      </div>

      {cargando ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Cargando usuarios...</div>
      ) : (
        <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #cbd5e1", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #cbd5e1", color: "#475569" }}>
                <th style={{ padding: "14px 16px" }}>Nombre Completo</th>
                <th style={{ padding: "14px 16px" }}>Documento</th>
                <th style={{ padding: "14px 16px" }}>Correo</th>
                <th style={{ padding: "14px 16px" }}>Rol ID</th>
                <th style={{ padding: "14px 16px" }}>Estado</th>
                <th style={{ padding: "14px 16px", textAlign: "right" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map((u) => (
                <tr key={u.id_usuario} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "14px 16px", fontWeight: "600", color: "#0f172a" }}>
                    {u.nombres} {u.apellidos}
                  </td>
                  <td style={{ padding: "14px 16px", color: "#334155" }}>
                    {u.tipo_documento}: {u.documento}
                  </td>
                  <td style={{ padding: "14px 16px", color: "#334155" }}>{u.correo}</td>
                  <td style={{ padding: "14px 16px" }}>
                    <span style={{ backgroundColor: "#eff6ff", color: "#1d4ed8", padding: "3px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "600" }}>
                      Rol #{u.id_rol}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <span style={{ padding: "3px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "600", backgroundColor: u.estado ? "#d1fae5" : "#ffe4e6", color: u.estado ? "#047857" : "#be123c" }}>
                      {u.estado ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <Button variante="secundario" tamano="sm" onClick={() => abrirEditar(u)}>
                      <Edit3 size={14} /> Editar
                    </Button>
                    <Button 
                      variante={u.estado ? "peligro" : "primario"} 
                      tamano="sm" 
                      onClick={() => cambiarEstadoUsuario(u.id_usuario, u.estado)}
                    >
                      <Power size={14} /> {u.estado ? "Desactivar" : "Activar"}
                    </Button>
                  </td>
                </tr>
              ))}
              {usuariosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>
                    No se encontraron usuarios registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modalAbierto && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, padding: "20px" }}>
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", width: "100%", maxWidth: "600px", padding: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.15)", maxHeight: "90vh", overflowY: "auto" }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px" }}>
              <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#0f172a" }}>
                {modoEdicion ? "Editar Usuario" : "Crear Nuevo Usuario"}
              </h2>
              <Button variante="secundario" tamano="sm" onClick={() => setModalAbierto(false)}>Cerrar</Button>
            </div>

            {passwordCreada ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ backgroundColor: "#ecfdf5", border: "1px solid #10b981", padding: "20px", borderRadius: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#065f46", fontWeight: "bold", marginBottom: "8px", fontSize: "1.1rem" }}>
                    <CheckCircle size={22} /> ¡Usuario guardado con éxito!
                  </div>
                  <p style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#047857" }}>
                    Copie la contraseña temporal que se generó para este usuario. Por seguridad, no se volverá a mostrar:
                  </p>
                  <div style={{ padding: "12px", backgroundColor: "#fff", fontFamily: "monospace", fontWeight: "bold", fontSize: "18px", textAlign: "center", borderRadius: "6px", border: "1px dashed #10b981", color: "#0f172a", letterSpacing: "1px" }}>
                    {passwordCreada}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button onClick={() => setModalAbierto(false)}>Cerrar y Continuar</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "4px" }}>Tipo Doc</label>
                    <select 
                      value={form.tipo_documento} 
                      onChange={(e) => setForm({...form, tipo_documento: e.target.value})}
                      style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                    >
                      <option value="CC">CC</option>
                      <option value="CE">CE</option>
                      <option value="Pasaporte">Pasaporte</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "4px" }}>Número de Documento</label>
                    <input 
                      type="text" 
                      value={form.documento} 
                      onChange={(e) => setForm({...form, documento: e.target.value})}
                      style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                      required 
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <Input etiqueta="Nombres" value={form.nombres} onChange={(e) => setForm({...form, nombres: e.target.value})} required />
                  <Input etiqueta="Apellidos" value={form.apellidos} onChange={(e) => setForm({...form, apellidos: e.target.value})} required />
                </div>

                <Input
  etiqueta="Correo Electrónico"
  type="email"
  value={form.correo}
  onChange={(e) => setForm({ ...form, correo: e.target.value })}
  required
/>

<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
  <div>
    <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "4px" }}>Rol</label>
    <select
      value={form.id_rol}
      onChange={(e) => setForm({ ...form, id_rol: Number(e.target.value) })}
      style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
    >
      <option value={1}>1 - Administrador</option>
      <option value={2}>2 - Médico</option>
      <option value={3}>3 - Enfermero Jefe</option>
      <option value={4}>4 - Enfermero</option>
      <option value={5}>5 - Farmacéutico</option>
    </select>
  </div>
  <Input
    etiqueta="Teléfono"
    type="tel"
    minLength={7}
    value={form.telefono}
    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
    required
  />
</div>

                <Input etiqueta="Especialidad" value={form.especialidad} onChange={(e) => setForm({ ...form, especialidad: e.target.value })} required />

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                  <Button type="button" variante="secundario" onClick={() => setModalAbierto(false)}>Cancelar</Button>
                  <Button type="submit">{modoEdicion ? "Guardar Cambios" : "Guardar y Generar Clave"}</Button>
                </div>

              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}