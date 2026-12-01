import api from "./api";

export const ordenService = {
  async listar() {
    try {
      const response = await api.get(`/ordenes?_t=${Date.now()}`);
      console.log("RESPUESTA CRUDA DE /ordenes:", response);

      // Si tu api.js usa fetch nativo o un interceptor de axios, extraemos el arreglo sea como sea:
      if (Array.isArray(response)) return response;
      if (response && Array.isArray(response.data)) return response.data;
      if (response && Array.isArray(response.datos)) return response.datos;
      if (response && Array.isArray(response.ordenes)) return response.ordenes;

      return [];
    } catch (error) {
      console.error("Error en ordenService.listar:", error);
      throw error;
    }
  },

  async crear(datosOrden) {
    const response = await api.post("/ordenes", datosOrden);
    return response?.data || response;
  }
};