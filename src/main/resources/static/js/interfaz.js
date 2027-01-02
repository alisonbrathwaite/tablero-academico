let datos = { materias: [], actividades: [], resumenes: [] };

const NOMBRES = { parcial: "Parcial", tarea: "Tarea", proyecto: "Proyecto final", semestral: "Semestral", asistencia: "Asistencia" };
const PLURALES = { parcial: "Parciales", tarea: "Tareas", proyecto: "Proyecto final", semestral: "Semestral", asistencia: "Asistencia" };
const nombreTipo = t => NOMBRES[t] || t;

function categoriaDe(materia, tipo) {
  return materia && materia.categorias ? materia.categorias.find(c => c.tipo === tipo) : null;
}

function resumenDe(materia) {
  return datos.resumenes.find(r => r.materiaId === materia.id);
}

async function recargar() {
  datos = await api.datos();
  pintar();
}

async function ejecutar(accion) {
  try {
    await accion();
    await recargar();
  } catch (e) {
    if (e.sesion) mostrarLogin(e.message);
    else alert(e.message);
  }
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
  pintarPortafolio();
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
    const clase = a.estado === "pendiente" ? a.urgencia : "entregada";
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
  const lista = datos.materias.filter(m => {
    const r = resumenDe(m);
    return r && r.clases.length;
  });
  seccion.hidden = !lista.length;
  if (!lista.length) return;

  const select = document.getElementById("asistencia-materia");
  const actual = select.value;
  select.innerHTML = lista.map(m => `<option value="${m.id}">${escapar(m.nombre)}</option>`).join("");
  if (actual && lista.some(m => String(m.id) === actual)) select.value = actual;

  const materia = lista.find(m => m.id === Number(select.value));
  const r = resumenDe(materia);
  const a = r.asistencia;

  let texto = `<p><strong>Asististe a ${a.asistidas} de ${a.total} clases</strong> · ${a.porcentaje.toFixed(0)}% de asistencia · Faltas: ${a.faltas} · Sin registrar: ${a.pendientes}</p>`;
  if (a.peso > 0) {
    texto += `<p>La asistencia vale ${a.peso}%. Llevas ${a.puntos.toFixed(2)}% y puedes llegar hasta ${a.puntosPosibles.toFixed(2)}%.</p>`;
  }
  texto += `<button class="suave" data-accion="marcar-pasadas" data-id="${materia.id}">Marcar pasadas como asistí</button>`;
  document.getElementById("asistencia-resumen").innerHTML = texto;

  const simbolos = { asistio: "✓ ", falto: "✗ ", "sin-clase": "", pendiente: "" };
  document.getElementById("asistencia-clases").innerHTML = r.clases.map(c =>
    `<button class="clase ${c.estado}" data-accion="clase" data-id="${materia.id}" data-fecha="${c.fecha}" data-estado="${c.estado}">${simbolos[c.estado] || ""}${etiquetaFecha(c.fecha)}</button>`
  ).join("");
}

function pintarResumen() {
  const contenedor = document.getElementById("resumen-materias");

  if (!datos.materias.length) {
    contenedor.innerHTML = "<p>Aún no hay materias 🍂</p>";
    return;
  }

  contenedor.innerHTML = datos.materias.map(m => {
    const r = resumenDe(m);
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

    const distribucion = m.categorias.map(c => `${PLURALES[c.tipo] || c.tipo} ${c.peso}%`).join(" · ");
    const parciales = categoriaDe(m, "parcial");
    const asis = r.asistencia && r.asistencia.peso > 0 ? r.asistencia : null;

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
  const form = e.target;
  const categorias = [];

  document.querySelectorAll("#form-materia .cat").forEach(fila => {
    const peso = Number(fila.querySelector(".peso").value) || 0;
    if (peso <= 0) return;
    const categoria = { tipo: fila.dataset.tipo, peso };
    if (fila.dataset.tipo === "parcial") {
      categoria.cantidad = Math.max(1, Math.floor(Number(fila.querySelector(".cant").value) || 1));
    }
    categorias.push(categoria);
  });

  const materia = {
    nombre: document.getElementById("materia-nombre").value.trim(),
    notaMinima: Number(document.getElementById("materia-minima").value),
    categorias,
    dias: [...document.querySelectorAll("#form-materia .dia:checked")].map(i => Number(i.value)),
    inicio: document.getElementById("horario-inicio").value || null,
    semanas: Math.floor(Number(document.getElementById("horario-semanas").value) || 0) || null
  };

  ejecutar(async () => {
    await api.crearMateria(materia);
    form.reset();
    actualizarSuma();
  });
});

document.getElementById("actividad-materia").addEventListener("change", pintarSelectTipos);
document.getElementById("actividad-tipo").addEventListener("change", pintarInfoPeso);
document.getElementById("asistencia-materia").addEventListener("change", pintarAsistencia);

document.getElementById("form-actividad").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const materia = materiaSeleccionada();
  if (!materia) {
    alert("Primero agrega una materia.");
    return;
  }

  const notaTexto = document.getElementById("actividad-nota").value;
  const actividad = {
    materiaId: materia.id,
    nombre: document.getElementById("actividad-nombre").value.trim(),
    tipo: document.getElementById("actividad-tipo").value,
    entrega: document.getElementById("actividad-entrega").value,
    estado: document.getElementById("actividad-estado").value,
    nota: notaTexto === "" ? null : Number(notaTexto)
  };

  ejecutar(async () => {
    await api.crearActividad(actividad);
    form.reset();
  });
});

document.addEventListener("click", e => {
  const boton = e.target.closest("button[data-accion]");
  if (!boton) return;
  const id = Number(boton.dataset.id);
  const accion = boton.dataset.accion;

  if (accion === "entregar") {
    ejecutar(() => api.cambiarEstado(id, "entregada"));
  }

  if (accion === "calificar") {
    const texto = prompt("¿Qué nota obtuviste, de 0 a 100?");
    if (texto === null || texto.trim() === "") return;
    const nota = Number(texto.replace(",", "."));
    if (isNaN(nota)) { alert("Escribe un número."); return; }
    ejecutar(() => api.calificar(id, nota));
  }

  if (accion === "ajustar-parciales") {
    const cat = categoriaDe(datos.materias.find(m => m.id === id), "parcial");
    const texto = prompt(`¿Cuántos parciales habrá en total? Ahora son ${cat.cantidad}.`);
    if (texto === null) return;
    const n = Number(texto);
    if (!Number.isInteger(n)) { alert("Escribe un número entero."); return; }
    ejecutar(() => api.ajustarParciales(id, n));
  }

  if (accion === "clase") {
    const siguiente = { pendiente: "asistio", asistio: "falto", falto: "sin-clase", "sin-clase": "pendiente" }[boton.dataset.estado];
    ejecutar(() => api.marcarClase(id, boton.dataset.fecha, siguiente));
  }

  if (accion === "marcar-pasadas") {
    ejecutar(() => api.marcarPasadas(id));
  }

  if (accion === "borrar-actividad") {
    if (!confirm("¿Borrar esta actividad?")) return;
    ejecutar(() => api.borrarActividad(id));
  }

  if (accion === "borrar-materia") {
    if (!confirm("Se borrará la materia y todas sus actividades. ¿Continuar?")) return;
    ejecutar(() => api.borrarMateria(id));
  }
});

document.getElementById("btn-exportar").addEventListener("click", () => exportar(datos));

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

const pantallaLogin = document.getElementById("pantalla-login");
let modoRegistro = false;

function mostrarErrorLogin(texto) {
  const caja = document.getElementById("login-error");
  caja.textContent = texto;
  caja.hidden = !texto;
}

function elegirModo(registro) {
  modoRegistro = registro;
  document.getElementById("tab-entrar").classList.toggle("activa", !registro);
  document.getElementById("tab-registro").classList.toggle("activa", registro);
  document.getElementById("login-enviar").textContent = registro ? "Crear cuenta" : "Entrar";
  document.getElementById("login-ayuda").hidden = !registro;
  document.getElementById("login-clave").autocomplete = registro ? "new-password" : "current-password";
  mostrarErrorLogin("");
}

function mostrarLogin(mensaje) {
  datos = { materias: [], actividades: [], resumenes: [] };
  document.getElementById("contenido").hidden = true;
  document.getElementById("pie").hidden = true;
  document.getElementById("acciones").hidden = true;
  modalAyuda.hidden = true;
  pantallaLogin.hidden = false;
  mostrarErrorLogin(mensaje || "");
  document.getElementById("login-usuario").focus();
}

async function iniciarApp(usuario) {
  document.getElementById("usuario-actual").textContent = `☕ ${usuario}`;
  pantallaLogin.hidden = true;
  document.getElementById("contenido").hidden = false;
  document.getElementById("pie").hidden = false;
  document.getElementById("acciones").hidden = false;
  await recargar();
  if (!ayudaOculta()) abrirAyuda();
}

document.getElementById("tab-entrar").addEventListener("click", () => elegirModo(false));
document.getElementById("tab-registro").addEventListener("click", () => elegirModo(true));

document.getElementById("form-login").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const usuario = document.getElementById("login-usuario").value.trim();
  const clave = document.getElementById("login-clave").value;
  try {
    const respuesta = modoRegistro ? await api.registro(usuario, clave) : await api.login(usuario, clave);
    form.reset();
    await iniciarApp(respuesta.usuario);
  } catch (err) {
    mostrarErrorLogin(err.message);
  }
});

document.getElementById("btn-salir").addEventListener("click", async () => {
  try { await api.salir(); } catch {}
  elegirModo(false);
  mostrarLogin("");
});

(async () => {
  try {
    const sesion = await api.yo();
    if (sesion) await iniciarApp(sesion.usuario);
    else mostrarLogin("");
  } catch (e) {
    mostrarLogin(e.message);
  }
})();

const ORDEN_TIPOS = { parcial: 1, tarea: 2, proyecto: 3, semestral: 4 };

function tamanoLegible(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function pintarPortafolio() {
  const seccion = document.getElementById("seccion-portafolio");
  seccion.hidden = !datos.materias.length;
  if (!datos.materias.length) return;

  const select = document.getElementById("portafolio-materia");
  const actual = select.value;
  select.innerHTML = datos.materias.map(m => `<option value="${m.id}">${escapar(m.nombre)}</option>`).join("");
  if (actual && datos.materias.some(m => String(m.id) === actual)) select.value = actual;

  const materiaId = Number(select.value);
  const adjuntos = datos.adjuntos || [];
  const lista = datos.actividades
    .filter(a => a.materiaId === materiaId)
    .sort((a, b) => (ORDEN_TIPOS[a.tipo] || 9) - (ORDEN_TIPOS[b.tipo] || 9) || new Date(a.entrega) - new Date(b.entrega));

  const contenedor = document.getElementById("portafolio-lista");
  if (!lista.length) {
    contenedor.innerHTML = "<p>Esta materia todavía no tiene actividades.</p>";
    return;
  }

  contenedor.innerHTML = lista.map(a => {
    const archivos = adjuntos.filter(x => x.actividadId === a.id);
    const nota = a.estado === "calificada" ? ` · Nota: ${a.nota}` : "";
    return `
      <div class="trabajo">
        <div class="trabajo-cabecera">
          <div>
            <strong>${escapar(a.nombre)}</strong>
            <span>${nombreTipo(a.tipo)} · ${a.entrega}${nota}</span>
          </div>
          <label class="boton">Adjuntar
            <input type="file" class="subir-adjunto" data-id="${a.id}" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" hidden>
          </label>
        </div>
        ${archivos.length
          ? `<ul class="archivos">${archivos.map(x => `
              <li>
                <a href="/api/adjuntos/${x.id}">${escapar(x.nombre)}</a>
                <span>${tamanoLegible(x.tamano)}</span>
                <button class="suave" data-accion="borrar-adjunto" data-id="${x.id}">Quitar</button>
              </li>`).join("")}</ul>`
          : `<p class="ayuda">Sin archivos adjuntos.</p>`}
      </div>`;
  }).join("");
}

document.getElementById("portafolio-materia").addEventListener("change", pintarPortafolio);

document.addEventListener("change", e => {
  const entrada = e.target.closest("input.subir-adjunto");
  if (!entrada || !entrada.files.length) return;
  const archivo = entrada.files[0];
  const id = Number(entrada.dataset.id);
  entrada.value = "";
  ejecutar(() => api.subirAdjunto(id, archivo));
});

document.addEventListener("click", e => {
  const boton = e.target.closest("button[data-accion='borrar-adjunto']");
  if (!boton) return;
  if (!confirm("¿Quitar este archivo?")) return;
  ejecutar(() => api.borrarAdjunto(Number(boton.dataset.id)));
});