let datos = cargar();

const NOMBRES = { parcial: "Parcial", tarea: "Tarea", proyecto: "Proyecto final", semestral: "Semestral", asistencia: "Asistencia" };
const PLURALES = { parcial: "Parciales", tarea: "Tareas", proyecto: "Proyecto final", semestral: "Semestral", asistencia: "Asistencia" };
const nombreTipo = t => NOMBRES[t] || t;

function guardarYPintar() {
  guardar(datos);
  pintar();
}

function siguienteId(lista) {
  return lista.length ? Math.max(...lista.map(x => x.id)) + 1 : 1;
}

function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function materiaSeleccionada() {
  const id = Number(document.getElementById("actividad-materia").value);
  return datos.materias.find(m => m.id === id);
}

function textoPeso(materia, actividad) {
  const cat = categoriaDe(materia, actividad.tipo);
  if (!cat) return "";
  if (cat.tipo === "parcial") return `${(cat.peso / cat.cantidad).toFixed(1)}%`;
  if (cat.tipo === "tarea") return `promedio de tareas, ${cat.peso}% en total`;
  return `${cat.peso}%`;
}

function etiquetaFecha(texto) {
  const [y, m, d] = texto.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" });
}

function pintar() {
  pintarSelectMaterias();
  pintarSelectTipos();
  pintarPendientes();
  pintarAsistencia();
  pintarResumen();
}

function pintarSelectMaterias() {
  const select = document.getElementById("actividad-materia");
  const actual = select.value;
  select.innerHTML = datos.materias.length
    ? datos.materias.map(m => `<option value="${m.id}">${escapar(m.nombre)}</option>`).join("")
    : `<option value="">Primero agrega una materia</option>`;
  if (actual) select.value = actual;
}

function pintarSelectTipos() {
  const select = document.getElementById("actividad-tipo");
  const materia = materiaSeleccionada();
  const actual = select.value;
  const categorias = (materia && materia.categorias ? materia.categorias : []).filter(c => c.tipo !== "asistencia");
  select.innerHTML = categorias.length
    ? categorias.map(c => `<option value="${c.tipo}">${nombreTipo(c.tipo)}</option>`).join("")
    : `<option value="">Sin tipos disponibles</option>`;
  if (actual) select.value = actual;
  pintarInfoPeso();
}

function pintarInfoPeso() {
  const info = document.getElementById("info-peso");
  const cat = categoriaDe(materiaSeleccionada(), document.getElementById("actividad-tipo").value);
  if (!cat) { info.textContent = ""; return; }
  if (cat.tipo === "parcial") {
    info.textContent = `Cada parcial vale ${(cat.peso / cat.cantidad).toFixed(1)}%. Van ${cat.cantidad} en total.`;
  } else if (cat.tipo === "tarea") {
    info.textContent = `Las tareas valen ${cat.peso}% en total y se promedian.`;
  } else {
    info.textContent = `Vale ${cat.peso}%.`;
  }
}

function pintarPendientes() {
  const contenedor = document.getElementById("lista-pendientes");
  const pendientes = datos.actividades
    .filter(a => a.estado !== "calificada")
    .sort((a, b) => new Date(a.entrega) - new Date(b.entrega));

  if (!pendientes.length) {
    contenedor.innerHTML = "<p>No tienes nada pendiente. Hora de un cafecito ☕</p>";
    return;
  }

  contenedor.innerHTML = pendientes.map(a => {
    const materia = datos.materias.find(m => m.id === a.materiaId);
    const clase = a.estado === "pendiente" ? urgencia(a.entrega) : "entregada";
    return `
      <div class="fila ${clase}">
        <div>
          <strong>${escapar(a.nombre)}</strong>
          <span>${materia ? escapar(materia.nombre) : "Materia eliminada"} · ${nombreTipo(a.tipo)} · ${textoPeso(materia, a)}</span>
          <span>Entrega: ${a.entrega} · Estado: ${a.estado}</span>
        </div>
        <div class="botones">
          ${a.estado === "pendiente" ? `<button data-accion="entregar" data-id="${a.id}">Entregada</button>` : ""}
          <button data-accion="calificar" data-id="${a.id}">Calificar</button>
          <button class="suave" data-accion="borrar-actividad" data-id="${a.id}">Borrar</button>
        </div>
      </div>`;
  }).join("");
}

function pintarAsistencia() {
  const seccion = document.getElementById("seccion-asistencia");
  const lista = datos.materias.filter(m => clasesDe(m).length);
  seccion.hidden = !lista.length;
  if (!lista.length) return;

  const select = document.getElementById("asistencia-materia");
  const actual = select.value;
  select.innerHTML = lista.map(m => `<option value="${m.id}">${escapar(m.nombre)}</option>`).join("");
  if (actual && lista.some(m => String(m.id) === actual)) select.value = actual;

  const materia = lista.find(m => m.id === Number(select.value));
  const a = resumenAsistencia(materia);
  const registro = materia.registro || {};

  let texto = `<p><strong>Asististe a ${a.asistidas} de ${a.total} clases</strong> · ${a.porcentaje.toFixed(0)}% de asistencia · Faltas: ${a.faltas} · Sin registrar: ${a.pendientes}</p>`;
  if (a.peso > 0) {
    texto += `<p>La asistencia vale ${a.peso}%. Llevas ${a.puntos.toFixed(2)}% y puedes llegar hasta ${a.puntosPosibles.toFixed(2)}%.</p>`;
  }
  texto += `<button class="suave" data-accion="marcar-pasadas" data-id="${materia.id}">Marcar pasadas como asistí</button>`;
  document.getElementById("asistencia-resumen").innerHTML = texto;

  const simbolos = { asistio: "✓ ", falto: "✗ ", "sin-clase": "" };
  document.getElementById("asistencia-clases").innerHTML = clasesDe(materia).map(f => {
    const estado = registro[f] || "pendiente";
    return `<button class="clase ${estado}" data-accion="clase" data-id="${materia.id}" data-fecha="${f}">${simbolos[registro[f]] || ""}${etiquetaFecha(f)}</button>`;
  }).join("");
}

function pintarResumen() {
  const contenedor = document.getElementById("resumen-materias");

  if (!datos.materias.length) {
    contenedor.innerHTML = "<p>Aún no hay materias 🍂</p>";
    return;
  }

  contenedor.innerHTML = datos.materias.map(m => {
    const r = resumenMateria(m, datos.actividades);
    let mensaje;
    let clase = "";

    if (r.notaNecesaria === null) {
      mensaje = "No queda peso por evaluar.";
    } else if (r.enRiesgo) {
      mensaje = "La nota necesaria supera 100, la materia está en riesgo.";
      clase = "rojo";
    } else if (r.notaNecesaria <= 0) {
      mensaje = "Ya alcanzaste la nota mínima 🎉";
      clase = "verde";
    } else {
      mensaje = `Necesitas ${r.notaNecesaria.toFixed(1)} en lo que queda.`;
    }

    const distribucion = (m.categorias || [])
      .map(c => `${PLURALES[c.tipo] || c.tipo} ${c.peso}%`)
      .join(" · ");
    const parciales = categoriaDe(m, "parcial");
    const asis = categoriaDe(m, "asistencia") && clasesDe(m).length ? resumenAsistencia(m) : null;

    return `
      <div class="tarjeta ${clase}">
        <h3>${escapar(m.nombre)}</h3>
        <p class="ayuda">${distribucion}${parciales ? ` · ${parciales.cantidad} parciales` : ""}</p>
        <p>Nota mínima: ${m.notaMinima}</p>
        <p>Pendientes: ${r.pendientes} · Entregadas: ${r.entregadas} · Calificadas: ${r.calificadas}</p>
        ${asis ? `<p>Asistencia: ${asis.asistidas} de ${asis.total} clases, llevas ${asis.puntos.toFixed(2)}% de ${asis.peso}%</p>` : ""}
        <div class="barra"><div style="width:${Math.min(100, r.pesoEvaluado)}%"></div></div>
        <p>Evaluado: ${r.pesoEvaluado.toFixed(1)}% · Acumulado: ${r.acumulado.toFixed(1)}</p>
        <p>Promedio actual: ${r.promedio === null ? "sin notas aún" : r.promedio.toFixed(1)}</p>
        <p><strong>${mensaje}</strong></p>
        <div class="botones">
          ${parciales ? `<button data-accion="ajustar-parciales" data-id="${m.id}">Ajustar parciales</button>` : ""}
          <button class="suave" data-accion="borrar-materia" data-id="${m.id}">Borrar materia</button>
        </div>
      </div>`;
  }).join("");
}

function actualizarSuma() {
  let suma = 0;
  document.querySelectorAll("#form-materia .cat .peso").forEach(i => suma += Number(i.value) || 0);
  const etiqueta = document.getElementById("suma-pesos");
  etiqueta.textContent = `Suma: ${suma}%`;
  etiqueta.classList.toggle("suma-ok", Math.round(suma * 100) / 100 === 100);
}

document.getElementById("form-materia").addEventListener("input", actualizarSuma);

document.getElementById("form-materia").addEventListener("submit", e => {
  e.preventDefault();
  const categorias = [];
  let suma = 0;

  document.querySelectorAll("#form-materia .cat").forEach(fila => {
    const peso = Number(fila.querySelector(".peso").value) || 0;
    suma += peso;
    if (peso <= 0) return;
    const categoria = { tipo: fila.dataset.tipo, peso };
    if (fila.dataset.tipo === "parcial") {
      categoria.cantidad = Math.max(1, Math.floor(Number(fila.querySelector(".cant").value) || 1));
    }
    categorias.push(categoria);
  });

  if (Math.round(suma * 100) / 100 !== 100) {
    alert(`Los porcentajes suman ${suma}% y deben sumar 100%.`);
    return;
  }

  const dias = [...document.querySelectorAll("#form-materia .dia:checked")].map(i => Number(i.value));
  const inicio = document.getElementById("horario-inicio").value;
  const semanas = Math.floor(Number(document.getElementById("horario-semanas").value) || 0);
  const horario = dias.length && inicio && semanas > 0 ? { dias, inicio, semanas } : null;

  if (categorias.some(c => c.tipo === "asistencia") && !horario) {
    alert("Para llevar la asistencia necesito los días de clase, el primer día y las semanas del semestre.");
    return;
  }

  const materia = {
    id: siguienteId(datos.materias),
    nombre: document.getElementById("materia-nombre").value.trim(),
    notaMinima: Number(document.getElementById("materia-minima").value),
    categorias
  };
  if (horario) {
    materia.horario = horario;
    materia.registro = {};
  }

  datos.materias.push(materia);
  e.target.reset();
  actualizarSuma();
  guardarYPintar();
});

document.getElementById("actividad-materia").addEventListener("change", pintarSelectTipos);
document.getElementById("actividad-tipo").addEventListener("change", pintarInfoPeso);
document.getElementById("asistencia-materia").addEventListener("change", pintarAsistencia);

document.getElementById("form-actividad").addEventListener("submit", e => {
  e.preventDefault();
  const materia = materiaSeleccionada();
  const tipo = document.getElementById("actividad-tipo").value;
  const estado = document.getElementById("actividad-estado").value;
  const notaTexto = document.getElementById("actividad-nota").value;

  if (!materia || !tipo) {
    alert("Primero agrega una materia.");
    return;
  }
  if (estado === "calificada" && notaTexto === "") {
    alert("Una actividad calificada necesita su nota.");
    return;
  }

  const cat = categoriaDe(materia, tipo);
  const existentes = datos.actividades.filter(a => a.materiaId === materia.id && a.tipo === tipo).length;

  if (tipo === "parcial" && existentes >= cat.cantidad) {
    alert(`Ya registraste los ${cat.cantidad} parciales. Si hubo más, ajusta la cantidad en la tarjeta de la materia.`);
    return;
  }
  if ((tipo === "proyecto" || tipo === "semestral") && existentes >= 1) {
    alert(`Esta materia ya tiene su ${nombreTipo(tipo).toLowerCase()}.`);
    return;
  }

  datos.actividades.push({
    id: siguienteId(datos.actividades),
    materiaId: materia.id,
    nombre: document.getElementById("actividad-nombre").value.trim(),
    tipo,
    entrega: document.getElementById("actividad-entrega").value,
    nota: estado === "calificada" ? Number(notaTexto) : null,
    estado
  });
  e.target.reset();
  guardarYPintar();
});

document.addEventListener("click", e => {
  const boton = e.target.closest("button[data-accion]");
  if (!boton) return;
  const id = Number(boton.dataset.id);
  const accion = boton.dataset.accion;

  if (accion === "entregar") {
    datos.actividades.find(a => a.id === id).estado = "entregada";
  }

  if (accion === "calificar") {
    const texto = prompt("¿Qué nota obtuviste, de 0 a 100?");
    if (texto === null || texto.trim() === "") return;
    const nota = Number(texto.replace(",", "."));
    if (isNaN(nota) || nota < 0 || nota > 100) return;
    const actividad = datos.actividades.find(a => a.id === id);
    actividad.nota = nota;
    actividad.estado = "calificada";
  }

  if (accion === "ajustar-parciales") {
    const materia = datos.materias.find(m => m.id === id);
    const cat = categoriaDe(materia, "parcial");
    const hechos = datos.actividades.filter(a => a.materiaId === id && a.tipo === "parcial").length;
    const minimo = Math.max(1, hechos);
    const texto = prompt(`¿Cuántos parciales habrá en total? Ahora son ${cat.cantidad}.`);
    if (texto === null) return;
    const n = Number(texto);
    if (!Number.isInteger(n) || n < minimo) {
      alert(`Escribe un número entero de ${minimo} en adelante.`);
      return;
    }
    cat.cantidad = n;
  }

  if (accion === "clase") {
    const materia = datos.materias.find(m => m.id === id);
    materia.registro = materia.registro || {};
    const fecha = boton.dataset.fecha;
    const siguiente = { "": "asistio", asistio: "falto", falto: "sin-clase", "sin-clase": "" }[materia.registro[fecha] || ""];
    if (siguiente) materia.registro[fecha] = siguiente;
    else delete materia.registro[fecha];
  }

  if (accion === "marcar-pasadas") {
    const materia = datos.materias.find(m => m.id === id);
    materia.registro = materia.registro || {};
    const hoy = fechaTexto(new Date());
    clasesDe(materia).forEach(f => {
      if (f <= hoy && !materia.registro[f]) materia.registro[f] = "asistio";
    });
  }

  if (accion === "borrar-actividad") {
    if (!confirm("¿Borrar esta actividad?")) return;
    datos.actividades = datos.actividades.filter(a => a.id !== id);
  }

  if (accion === "borrar-materia") {
    if (!confirm("Se borrará la materia y todas sus actividades. ¿Continuar?")) return;
    datos.materias = datos.materias.filter(m => m.id !== id);
    datos.actividades = datos.actividades.filter(a => a.materiaId !== id);
  }

  guardarYPintar();
});

document.getElementById("btn-exportar").addEventListener("click", () => exportar(datos));

document.getElementById("archivo-importar").addEventListener("change", e => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  importar(archivo, nuevos => {
    datos = nuevos;
    guardarYPintar();
  });
  e.target.value = "";
});

pintar();

const modalAyuda = document.getElementById("modal-ayuda");
const CLAVE_AYUDA = "tablero-ayuda-oculta";

function ayudaOculta() {
  try { return localStorage.getItem(CLAVE_AYUDA) === "si"; } catch { return false; }
}

function abrirAyuda() {
  document.getElementById("no-mostrar").checked = ayudaOculta();
  modalAyuda.hidden = false;
}

function cerrarAyuda() {
  try {
    if (document.getElementById("no-mostrar").checked) {
      localStorage.setItem(CLAVE_AYUDA, "si");
    } else {
      localStorage.removeItem(CLAVE_AYUDA);
    }
  } catch {}
  modalAyuda.hidden = true;
}

document.getElementById("btn-ayuda").addEventListener("click", abrirAyuda);
document.getElementById("cerrar-ayuda").addEventListener("click", cerrarAyuda);
modalAyuda.addEventListener("click", e => { if (e.target === modalAyuda) cerrarAyuda(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !modalAyuda.hidden) cerrarAyuda(); });

if (!ayudaOculta()) abrirAyuda();