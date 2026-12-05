function categoriaDe(materia, tipo) {
  return materia && materia.categorias ? materia.categorias.find(c => c.tipo === tipo) : null;
}

function fechaTexto(f) {
  const p = n => String(n).padStart(2, "0");
  return `${f.getFullYear()}-${p(f.getMonth() + 1)}-${p(f.getDate())}`;
}

function clasesDe(materia) {
  const h = materia.horario;
  if (!h || !h.dias || !h.dias.length || !h.inicio || !h.semanas) return [];
  const [y, m, d] = h.inicio.split("-").map(Number);
  const clases = [];
  for (let i = 0; i < h.semanas * 7; i++) {
    const f = new Date(y, m - 1, d + i);
    if (h.dias.includes(f.getDay())) clases.push(fechaTexto(f));
  }
  return clases;
}

function resumenAsistencia(materia) {
  const registro = materia.registro || {};
  const clases = clasesDe(materia).filter(f => registro[f] !== "sin-clase");
  const total = clases.length;
  const asistidas = clases.filter(f => registro[f] === "asistio").length;
  const faltas = clases.filter(f => registro[f] === "falto").length;
  const cat = categoriaDe(materia, "asistencia");
  const peso = cat ? cat.peso : 0;
  return {
    total,
    asistidas,
    faltas,
    pendientes: total - asistidas - faltas,
    porcentaje: total ? (asistidas / total) * 100 : 0,
    peso,
    puntos: total ? (peso * asistidas) / total : 0,
    puntosPosibles: total ? (peso * (total - faltas)) / total : 0,
    pesoEvaluado: total ? (peso * (asistidas + faltas)) / total : 0
  };
}

function resumenMateria(materia, actividades) {
  const propias = actividades.filter(a => a.materiaId === materia.id);
  let acumulado = 0;
  let pesoEvaluado = 0;

  (materia.categorias || []).forEach(cat => {
    if (cat.tipo === "asistencia") return;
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

  if (categoriaDe(materia, "asistencia")) {
    const a = resumenAsistencia(materia);
    acumulado += a.puntos;
    pesoEvaluado += a.pesoEvaluado;
  }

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