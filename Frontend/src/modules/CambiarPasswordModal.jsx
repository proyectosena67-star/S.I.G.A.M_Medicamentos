import { useState } from "react";
import Button from "../components/UI/Button";
import Input from "../components/UI/Input";
import Alert from "../components/UI/Alert";
import { KeyRound, Eye, EyeOff } from "lucide-react";

export default function CambiarPasswordModal() {
  const [form, setForm] = useState({ passwordActual: "", nuevaPassword: "", confirmarPassword: "" });
  const [mostrarPass, setMostrarPass] = useState({ actual: false, nueva: false, confirmar: false });
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.nuevaPassword !== form.confirmarPassword) {
      return setError("Las contraseñas nuevas no coinciden.");
    }

    try {
      const tokenGuardado = localStorage.getItem("sigam_token") || localStorage.getItem("access_token");
      
      const res = await fetch("http://localhost:3000/api/auth/cambiar-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: tokenGuardado ? `Bearer ${tokenGuardado}` : ""
        },
        body: JSON.stringify({
          password_actual: form.passwordActual,
          password_nueva: form.nuevaPassword
        })
      });

      const data = await res.json();
      console.log("Respuesta del servidor al cambiar contraseña:", data);

      if (!res.ok) {
        // Si el token expiró o es inválido, limpiamos y mandamos al login
        if (res.status === 401 || data.error?.includes("sigam_token") || data.mensaje?.includes("sigam_token")) {
          localStorage.removeItem("sigam_token");
          localStorage.removeItem("access_token");
          window.location.href = "/login";
          return;
        }
        throw new Error(data.error || data.mensaje || "No se pudo actualizar la contraseña");
      }

      setExito("¡Contraseña actualizada con éxito! Redirigiendo al login...");
      setTimeout(() => {
        localStorage.removeItem("sigam_token");
        localStorage.removeItem("access_token");
        window.location.href = "/login"; // Lo mandamos a iniciar sesión con su nueva clave
      }, 2000);
    } catch (err) {
      console.error("Error capturado:", err);
      setError(err.message || "Error al cambiar la contraseña");
    }
  };

  const toggleMostrar = (campo) => {
    setMostrarPass(prev => ({ ...prev, [campo]: !prev[campo] }));
  };

  const estiloInputContainer = { position: "relative", display: "flex", alignItems: "center" };
  const estiloBotonOjo = {
    position: "absolute",
    right: "12px",
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#64748b",
    display: "flex",
    alignItem: "center"
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "#f8fafc", display: "flex", justifyContent: "center", alignItems: "center", padding: "20px", zIndex: 9999 }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "12px", width: "100%", maxWidth: "450px", padding: "32px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", border: "1px solid #cbd5e1" }}>
        
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px", color: "#1d4ed8" }}>
          <KeyRound size={28} />
          <h2 style={{ margin: 0, fontSize: "1.4rem", color: "#0f172a" }}>Cambio de Contraseña Requerido</h2>
        </div>
        
        <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "20px", lineHeight: "1.5" }}>
          Es tu primer ingreso al sistema con una contraseña temporal. Por seguridad, debes establecer una nueva contraseña personal antes de continuar.
        </p>

        {error && <Alert tono="error">{error}</Alert>}
        {exito && <Alert tono="exito">{exito}</Alert>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          
          {/* Contraseña Actual */}
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px", color: "#334155" }}>Contraseña Temporal (Actual)</label>
            <div style={estiloInputContainer}>
              <input 
                type={mostrarPass.actual ? "text" : "password"}
                value={form.passwordActual} 
                onChange={(e) => setForm({...form, passwordActual: e.target.value})} 
                required 
                style={{ width: "100%", padding: "10px 40px 10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", fontSize: "14px" }}
              />
              <button type="button" onClick={() => toggleMostrar("actual")} style={estiloBotonOjo}>
                {mostrarPass.actual ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Nueva Contraseña */}
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px", color: "#334155" }}>Nueva Contraseña</label>
            <div style={estiloInputContainer}>
              <input 
                type={mostrarPass.nueva ? "text" : "password"}
                value={form.nuevaPassword} 
                onChange={(e) => setForm({...form, nuevaPassword: e.target.value})} 
                required 
                style={{ width: "100%", padding: "10px 40px 10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", fontSize: "14px" }}
              />
              <button type="button" onClick={() => toggleMostrar("nueva")} style={estiloBotonOjo}>
                {mostrarPass.nueva ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Confirmar Nueva Contraseña */}
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px", color: "#334155"  }}>Confirmar Nueva Contraseña</label>
            <div style={estiloInputContainer}>
              <input 
                type={mostrarPass.confirmar ? "text" : "password"}
                value={form.confirmarPassword} 
                onChange={(e) => setForm({...form, confirmarPassword: e.target.value})} 
                required 
                style={{ width: "100%", padding: "10px 40px 10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", fontSize: "14px" }}
              />
              <button type="button" onClick={() => toggleMostrar("confirmar")} style={estiloBotonOjo}>
                {mostrarPass.confirmar ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div style={{ marginTop: "10px" }}>
            <Button type="submit" style={{ width: "100%", justifyContent: "center" }}>Actualizar y Entrar</Button>
          </div>
        </form>

      </div>
    </div>
  );
}