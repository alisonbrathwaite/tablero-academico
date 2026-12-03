function pesoActividad(materia, actividad) {
  if (!materia || !materia.categorias) return actividad.peso || 0;
  const cat = materia.categorias.find(c => c.tipo === actividad.tipo);
  return cat && cat.cantidad ? cat.peso / cat.cantidad : 0;
}

function resumenMateria(materia, actividades) {
  const propias = actividades.filter(a => a.materiaId === materia.id);
  const calificadas = propias.filter(a => a.estado === "calificada");

  const acumulado = calificadas.reduce((s, a) => s + (a.nota * pesoActividad(materia, a)) / 100, 0);
  const pesoEvaluado = calificadas.reduce((s, a) => s + pesoActividad(materia, a), 0);
  const pesoRestante = 100 - pesoEvaluado;

  let notaNecesaria = null;
  if (pesoRestante > 0) {
    notaNecesaria = ((materia.notaMinima - acumulado) / pesoRestante) * 100;
  }

  return {
    pendientes: propias.filter(a => a.estado === "pendiente").length,
    entregadas: propias.filter(a => a.estado === "entregada").length,
    calificadas: calificadas.length,
    acumulado,
    pesoEvaluado,
    pesoRestante,
    notaNecesaria,
    enRiesgo: notaNecesaria !== null && notaNecesaria > 100
  };
}

function urgencia(fechaEntrega) {
  const horas = (new Date(fechaEntrega) - new Date()) / 36e5;
  if (horas < 48) return "rojo";
  if (horas < 24 * 7) return "amarillo";
  return "verde";
}