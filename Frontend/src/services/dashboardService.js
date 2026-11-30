
const API_URL = "http://localhost:3000/api"; 

export const dashboardService = {
  async obtenerKpis() {
    const response = await fetch(`${API_URL}/kpis`);
    if (!response.ok) throw new Error("Error al obtener estadísticas");
    return await response.json();
  }
};