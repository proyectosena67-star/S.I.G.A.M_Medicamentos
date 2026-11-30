import { useState, useEffect } from "react";
import Button from "../components/UI/Button";
import Input from "../components/UI/Input";
import Alert from "../components/UI/Alert";
import { pacienteService } from "../services/pacienteService";
import { medicamentoService } from "../services/medicamentoService";
import { ordenService } from "../services/ordenService";

export default function OrdenForm({ onCerrar, onGuardado }) {
  const [pacientes, setPacientes] = useState([]);
  const [medicamentosCatalogo, setMedicamentosCatalogo] = useState([]);
  
  const [idPaciente, setIdPaciente] = useState("");
  const [detallesOrden, setDetallesOrden] = useState("");
  
  const [medicamentosOrden, setMedicamentosOrden] = useState([
    {
      id_medicamento: "",
      id_via: 1,
      id_presentacion: 1,
      dosis_cantidad: "",
      dosis_unidad: "mg",
      frecuencia_horas: 8,
      total_aplicaciones: 3,
      observaciones: ""
    }
  ]);

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarCatalogos() {
      try {
        const [listaPacientes, listaMedicamentos] = await Promise.all([
          pacienteService.listar(),
          medicamentoService.listar()
        ]);
        setPacientes(Array.isArray(listaPacientes) ? listaPacientes : []);
        setMedicamentosCatalogo(Array.isArray(listaMedicamentos) ? listaMedicamentos : []);
      } catch (err) {
        setError("No se pudieron cargar los datos iniciales.");
      }
    }
    cargarCatalogos();
  }, []);

  const agregarMedicamentoItem = () => {
    setMedicamentosOrden([
      ...medicamentosOrden,
      {
        id_medicamento: "",
        id_via: 1,
        id_presentacion: 1,
        dosis_cantidad: "",
        dosis_unidad: "mg",
        frecuencia_horas: 8,
        total_aplicaciones: 3,
        observaciones: ""
      }
    ]);
  };

  const eliminarMedicamentoItem = (index) => {
    if (medicamentosOrden.length === 1) return;
    setMedicamentosOrden(medicamentosOrden.filter((_, i) => i !== index));
  };

  const actualizarItem = (index, campo, valor) => {
    const nuevaLista = [...medicamentosOrden];
    nuevaLista[index][campo] = valor;
    setMedicamentosOrden(nuevaLista);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!idPaciente) {
      setError("Debe seleccionar un paciente.");
      return;
    }

    if (medicamentosOrden.length === 0) {
      setError("Debe agregar al menos un medicamento a la orden.");
      return;
    }

    for (const [i, item] of medicamentosOrden.entries()) {
      if (!item.id_medicamento) {
        setError(`Seleccione el medicamento #${i + 1}`);
        return;
      }
      if (!item.dosis_cantidad || Number(item.dosis_cantidad) <= 0) {
        setError(`La cantidad de dosis para el medicamento #${i + 1} debe ser mayor a 0.`);
        return;
      }
    }

    setCargando(true);
    try {
      const datosEnvio = {
        id_paciente: Number(idPaciente),
        detalles: detallesOrden,
        medicamentos: medicamentosOrden.map(item => ({
          ...item,
          id_medicamento: Number(item.id_medicamento),
          id_via: Number(item.id_via),
          id_presentacion: Number(item.id_presentacion),
          dosis_cantidad: Number(item.dosis_cantidad),
          frecuencia_horas: Number(item.frecuencia_horas),
          total_aplicaciones: Number(item.total_aplicaciones)
        }))
      };

      await ordenService.crear(datosEnvio);
      onGuardado();
    } catch (err) {
      setError(err.message || "Error al registrar la orden médica.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, padding: "20px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "12px", width: "100%", maxWidth: "800px", maxHeight: "90vh", overflowY: "auto", padding: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.15)" }}>
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#0f172a" }}>Nueva Orden Médica</h2>
          <Button variante="secundario" tamano="sm" onClick={onCerrar}>Cerrar</Button>
        </div>

        {error && <Alert tono="error" style={{ marginBottom: "16px" }}>{error}</Alert>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "6px", color: "#334155" }}>
              Paciente (*)
            </label>
            <select
              value={idPaciente}
              onChange={(e) => setIdPaciente(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "0.95rem" }}
              required
            >
              <option value="">Seleccione un paciente...</option>
              {pacientes.map((p) => (
                <option key={p.id_paciente} value={p.id_paciente}>
                  {p.tipo_documento} {p.documento} - {p.nombres} {p.apellidos}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Input
              etiqueta="Diagnóstico o Observaciones generales"
              placeholder="Ej. Paciente con cuadro clínico..."
              value={detallesOrden}
              onChange={(e) => setDetallesOrden(e.target.value)}
            />
          </div>

          <hr style={{ border: "0", borderTop: "1px solid #e2e8f0", margin: "10px 0" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#1e293b" }}>Medicamentos Prescritos</h3>
            <Button tipo="button" variante="secundario" tamano="sm" onClick={agregarMedicamentoItem}>
              + Agregar otro medicamento
            </Button>
          </div>

          {medicamentosOrden.map((item, index) => (
            <div key={index} style={{ backgroundColor: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #cbd5e1", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#475569" }}>Medicamento #{index + 1}</span>
                {medicamentosOrden.length > 1 && (
                  <button type="button" onClick={() => eliminarMedicamentoItem(index)} style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "0.85rem", fontWeight: "600" }}>
                    Eliminar
                  </button>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Medicamento (*)</label>
                  <select
                    value={item.id_medicamento}
                    onChange={(e) => actualizarItem(index, "id_medicamento", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                    required
                  >
                    <option value="">Seleccione fármaco...</option>
                    {medicamentosCatalogo.map((m) => (
                      <option key={m.id_medicamento} value={m.id_medicamento}>
                        {m.nombre_generico} ({m.nombre_comercial})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Vía (*)</label>
                  <select
                    value={item.id_via}
                    onChange={(e) => actualizarItem(index, "id_via", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                  >
                    <option value={1}>Oral</option>
                    <option value={2}>Intravenosa</option>
                    <option value={3}>Intramuscular</option>
                    <option value={4}>Subcutánea</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Dosis por toma (*)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ej. 500"
                    value={item.dosis_cantidad}
                    onChange={(e) => actualizarItem(index, "dosis_cantidad", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Unidad de Dosis (*)</label>
                  <select
                    value={item.dosis_unidad}
                    onChange={(e) => actualizarItem(index, "dosis_unidad", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                    required
                  >
                    <option value="mg">mg</option>
                    <option value="ml">ml</option>
                    <option value="cc">cc</option>
                    <option value="g">g</option>
                    <option value="tabletas">tabletas</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Frecuencia (horas)</label>
                  <input
                    type="number"
                    min="1"
                    value={item.frecuencia_horas}
                    onChange={(e) => actualizarItem(index, "frecuencia_horas", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Total Aplicaciones</label>
                  <input
                    type="number"
                    min="1"
                    value={item.total_aplicaciones}
                    onChange={(e) => actualizarItem(index, "total_aplicaciones", e.target.value)}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "600", marginBottom: "4px" }}>Observaciones específicas</label>
                <input
                  type="text"
                  placeholder="Ej. Administrar con abundante agua"
                  value={item.observaciones}
                  onChange={(e) => actualizarItem(index, "observaciones", e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.9rem" }}
                />
              </div>

            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "10px" }}>
            <Button tipo="button" variante="secundario" onClick={onCerrar}>Cancelar</Button>
            <Button tipo="submit" cargando={cargando}>Guardar Orden Médica</Button>
          </div>

        </form>
      </div>
    </div>
  );
}