let datos = cargar();

const NOMBRES = { parcial: "Parcial", tarea: "Tarea", proyecto: "Proyecto", quiz: "Quiz" };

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

function pintar() {
  pintarSelectMaterias();
  pintarSelectTipos();
  pintarPendientes();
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
  const categorias = materia && materia.categorias ? materia.categorias : [];
  select.innerHTML = categorias.length
    ? categorias.map(c => `<option value="${c.tipo}">${NOMBRES[c.tipo]}</option>`).join("")
    : `<option value="">Sin tipos disponibles</option>`;
  if (actual) select.value = actual;
  pintarInfoPeso();
}

function pintarInfoPeso() {
  const info = document.getElementById("info-peso");
  const materia = materiaSeleccionada();
  const tipo = document.getElementById("actividad-tipo").value;
  const cat = materia && materia.categorias ? materia.categorias.find(c => c.tipo === tipo) : null;
  info.textContent = cat
    ? `Cada una vale ${(cat.peso / cat.cantidad).toFixed(1)}% y hay ${cat.cantidad} en total.`
    : "";
}

function pintarPendientes() {
  const contenedor = document.getElementById("lista-pendientes");
  const pendientes = datos.actividades
    .filter(a => a.estado !== "calificada")
    .sort((a, b) => new Date(a.entrega) - new Date(b.entrega));

  if (!pendientes.length) {
    contenedor.innerHTML = "<p>No tienes actividades pendientes ✨</p>";
    return;
  }

  contenedor.innerHTML = pendientes.map(a => {
    const materia = datos.materias.find(m => m.id === a.materiaId);
    const clase = a.estado === "pendiente" ? urgencia(a.entrega) : "entregada";
    const peso = pesoActividad(materia, a);
    return `
      <div class="fila ${clase}">
        <div>
          <strong>${escapar(a.nombre)}</strong>
          <span>${materia ? escapar(materia.nombre) : "Materia eliminada"} · ${NOMBRES[a.tipo]} · ${peso.toFixed(1)}%</span>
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

function pintarResumen() {
  const contenedor = document.getElementById("resumen-materias");

  if (!datos.materias.length) {
    contenedor.innerHTML = "<p>Aún no hay materias 🌷</p>";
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
      .map(c => `${NOMBRES[c.tipo]} ${c.peso}%`)
      .join(" · ");

    return `
      <div class="tarjeta ${clase}">
        <h3>${escapar(m.nombre)}</h3>
        <p class="ayuda">${distribucion}</p>
        <p>Nota mínima: ${m.notaMinima}</p>
        <p>Pendientes: ${r.pendientes} · Entregadas: ${r.entregadas} · Calificadas: ${r.calificadas}</p>
        <div class="barra"><div style="width:${r.pesoEvaluado}%"></div></div>
        <p>Acumulado: ${r.acumulado.toFixed(1)} · Evaluado: ${r.pesoEvaluado.toFixed(1)}%</p>
        <p><strong>${mensaje}</strong></p>
        <button class="suave" data-accion="borrar-materia" data-id="${m.id}">Borrar materia</button>
      </div>`;
  }).join("");
}

function actualizarSuma() {
  let suma = 0;
  document.querySelectorAll("#form-materia .cat .peso").forEach(i => suma += Number(i.value) || 0);
  const etiqueta = document.getElementById("suma-pesos");
  etiqueta.textContent = `Suma: ${suma}%`;
  etiqueta.classList.toggle("suma-ok", suma === 100);
}

document.getElementById("form-materia").addEventListener("input", actualizarSuma);

document.getElementById("form-materia").addEventListener("submit", e => {
  e.preventDefault();
  const categorias = [];
  let suma = 0;

  document.querySelectorAll("#form-materia .cat").forEach(fila => {
    const peso = Number(fila.querySelector(".peso").value) || 0;
    const cantidad = Math.max(1, Number(fila.querySelector(".cant").value) || 1);
    suma += peso;
    if (peso > 0) categorias.push({ tipo: fila.dataset.tipo, peso, cantidad });
  });

  if (suma !== 100) {
    alert(`Los porcentajes suman ${suma}% y deben sumar 100%.`);
    return;
  }

  datos.materias.push({
    id: siguienteId(datos.materias),
    nombre: document.getElementById("materia-nombre").value.trim(),
    notaMinima: Number(document.getElementById("materia-minima").value),
    categorias
  });
  e.target.reset();
  actualizarSuma();
  guardarYPintar();
});

document.getElementById("actividad-materia").addEventListener("change", pintarSelectTipos);
document.getElementById("actividad-tipo").addEventListener("change", pintarInfoPeso);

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

  const cat = materia.categorias.find(c => c.tipo === tipo);
  const existentes = datos.actividades.filter(a => a.materiaId === materia.id && a.tipo === tipo).length;
  if (existentes >= cat.cantidad) {
    alert(`Ya registraste las ${cat.cantidad} actividades de este tipo en esta materia.`);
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

  if (boton.dataset.accion === "entregar") {
    datos.actividades.find(a => a.id === id).estado = "entregada";
  }

  if (boton.dataset.accion === "calificar") {
    const texto = prompt("¿Qué nota obtuviste, de 0 a 100?");
    const nota = Number(texto);
    if (texto === null || texto.trim() === "" || isNaN(nota) || nota < 0 || nota > 100) return;
    const actividad = datos.actividades.find(a => a.id === id);
    actividad.nota = nota;
    actividad.estado = "calificada";
  }

  if (boton.dataset.accion === "borrar-actividad") {
    if (!confirm("¿Borrar esta actividad?")) return;
    datos.actividades = datos.actividades.filter(a => a.id !== id);
  }

  if (boton.dataset.accion === "borrar-materia") {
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