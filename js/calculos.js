function categoriaDe(materia, tipo) {
  return materia && materia.categorias ? materia.categorias.find(c => c.tipo === tipo) : null;
}

function resumenMateria(materia, actividades) {
  const propias = actividades.filter(a => a.materiaId === materia.id);
  let acumulado = 0;
  let pesoEvaluado = 0;

  (materia.categorias || []).forEach(cat => {
    const calificadas = propias.filter(a => a.tipo === cat.tipo && a.estado === "calificada");
    if (!calificadas.length) return;
    const suma = calificadas.reduce((s, a) => s + a.nota, 0);

    if (cat.tipo === "parcial") {
      acumulado += (suma / cat.cantidad) * cat.peso / 100;
      pesoEvaluado += cat.peso * calificadas.length / cat.cantidad;
    } else {
      acumulado += (suma / calificadas.length) * cat.peso / 100;
      pesoEvaluado += cat.peso;
    }
  });

  const pesoRestante = Math.max(0, 100 - pesoEvaluado);
  let notaNecesaria = null;
  if (pesoRestante > 0.0001) {
    notaNecesaria = ((materia.notaMinima - acumulado) / pesoRestante) * 100;
  }

  return {
    pendientes: propias.filter(a => a.estado === "pendiente").length,
    entregadas: propias.filter(a => a.estado === "entregada").length,
    calificadas: propias.filter(a => a.estado === "calificada").length,
    acumulado,
    pesoEvaluado,
    pesoRestante,
    promedio: pesoEvaluado > 0 ? (acumulado / pesoEvaluado) * 100 : null,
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