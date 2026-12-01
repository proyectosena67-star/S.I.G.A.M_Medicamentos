const API_URL = "http://localhost:3000/api";

function obtenerHeaders() {
  const token = localStorage.getItem("sigam_token") || localStorage.getItem("access_token");
  return {
    "Content-Type": "application/json",
    Authorization: token ? `Bearer ${token}` : "",
  };
}

export const usuarioService = {
  async listar() {
    const res = await fetch(`${API_URL}/usuarios`, {
      headers: obtenerHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al listar usuarios");
    
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.data)) return data.data;
    return [];
  },

  async crear(datos) {
    const res = await fetch(`${API_URL}/usuarios`, {
      method: "POST",
      headers: obtenerHeaders(),
      body: JSON.stringify(datos),
    });
    
    const data = await res.json();
    
    console.log("Respuesta cruda del servidor en el Service:", data); // <-- Míralo en F12 -> Console

    if (!res.ok) throw new Error(data.error || "Error al crear usuario");
    
    // Retornamos el objeto asegurando que mantenga la estructura de tu backend
    return data; 
  },

async actualizar(id, datos) {
  const res = await fetch(`${API_URL}/usuarios/${id}`, {
    method: "PATCH",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detalleTexto = Array.isArray(data.detalles)
      ? data.detalles.map((d) => `${d.campo}: ${d.mensaje}`).join(", ")
      : "";
    const baseMsg = data.mensaje || data.message || data.error || "Error al actualizar usuario";
    throw new Error(detalleTexto ? `${baseMsg} (${detalleTexto})` : baseMsg);
  }
  return data;
},

  async cambiarEstado(id, estado) {
    const res = await fetch(`${API_URL}/usuarios/${id}/estado`, {
      method: "PATCH",
      headers: obtenerHeaders(),
      body: JSON.stringify({ estado }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al cambiar el estado");
    return data;
  },
};