function resumenMateria(materia, actividades) {
  const propias = actividades.filter(a => a.materiaId === materia.id);
  const calificadas = propias.filter(a => a.estado === "calificada");

  const acumulado = calificadas.reduce((s, a) => s + (a.nota * a.peso) / 100, 0);
  const pesoEvaluado = calificadas.reduce((s, a) => s + a.peso, 0);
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
