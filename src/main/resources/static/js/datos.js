async function llamar(ruta, opciones) {
  let respuesta;
  try {
    respuesta = await fetch("/api" + ruta, opciones);
  } catch {
    throw new Error("No se pudo conectar con el servidor. Revisa que esté encendido.");
  }

  if (respuesta.status === 401 && !ruta.startsWith("/auth/")) {
    const error = new Error("Tu sesión terminó. Entra de nuevo.");
    error.sesion = true;
    throw error;
  }

  if (!respuesta.ok) {
    let mensaje = "El servidor devolvió un error.";
    try {
      const cuerpo = await respuesta.json();
      if (cuerpo.error) mensaje = cuerpo.error;
    } catch {}
    throw new Error(mensaje);
  }

  const texto = await respuesta.text();
  return texto ? JSON.parse(texto) : null;
}

function enviar(metodo, cuerpo) {
  return {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo)
  };
}

const api = {
  yo: async () => {
    try {
      const respuesta = await fetch("/api/auth/yo");
      return respuesta.ok ? await respuesta.json() : null;
    } catch {
      throw new Error("No se pudo conectar con el servidor. Revisa que esté encendido.");
    }
  },
  login: (usuario, clave) => llamar("/auth/login", enviar("POST", { usuario, clave })),
  registro: (usuario, clave) => llamar("/auth/registro", enviar("POST", { usuario, clave })),
  salir: () => llamar("/auth/salir", { method: "POST" }),

  datos: () => llamar("/datos"),
  crearMateria: materia => llamar("/materias", enviar("POST", materia)),
  borrarMateria: id => llamar(`/materias/${id}`, { method: "DELETE" }),
  ajustarParciales: (id, cantidad) => llamar(`/materias/${id}/parciales?cantidad=${cantidad}`, { method: "PUT" }),
  marcarClase: (id, fecha, estado) => llamar(`/materias/${id}/clases/${fecha}?estado=${estado}`, { method: "PUT" }),
  marcarPasadas: id => llamar(`/materias/${id}/marcar-pasadas`, { method: "POST" }),
  crearActividad: actividad => llamar("/actividades", enviar("POST", actividad)),
  cambiarEstado: (id, estado) => llamar(`/actividades/${id}/estado?estado=${estado}`, { method: "PUT" }),
  calificar: (id, valor) => llamar(`/actividades/${id}/nota?valor=${valor}`, { method: "PUT" }),
  borrarActividad: id => llamar(`/actividades/${id}`, { method: "DELETE" }),
  subirAdjunto: (actividadId, archivo) => {
    const formulario = new FormData();
    formulario.append("archivo", archivo);
    return llamar(`/actividades/${actividadId}/adjuntos`, { method: "POST", body: formulario });
  },
  borrarAdjunto: id => llamar(`/adjuntos/${id}`, { method: "DELETE" })
};

function exportar(datos) {
  const respaldo = { materias: datos.materias, actividades: datos.actividades };
  const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "tablero-academico.json";
  a.click();
}