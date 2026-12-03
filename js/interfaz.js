let datos = cargar();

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

function pintar() {
  pintarSelectMaterias();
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

function pintarPendientes() {
  const contenedor = document.getElementById("lista-pendientes");
  const pendientes = datos.actividades
    .filter(a => a.estado !== "calificada")
    .sort((a, b) => new Date(a.entrega) - new Date(b.entrega));

  if (!pendientes.length) {
    contenedor.innerHTML = "<p>No tienes actividades pendientes.</p>";
    return;
  }

  contenedor.innerHTML = pendientes.map(a => {
    const materia = datos.materias.find(m => m.id === a.materiaId);
    const clase = a.estado === "pendiente" ? urgencia(a.entrega) : "entregada";
    return `
      <div class="fila ${clase}">
        <div>
          <strong>${escapar(a.nombre)}</strong>
          <span>${materia ? escapar(materia.nombre) : "Materia eliminada"} · ${a.tipo} · ${a.peso}%</span>
          <span>Entrega: ${a.entrega} · Estado: ${a.estado}</span>
        </div>
        <div class="botones">
          ${a.estado === "pendiente" ? `<button data-accion="entregar" data-id="${a.id}">Entregada</button>` : ""}
          <button data-accion="calificar" data-id="${a.id}">Calificar</button>
          <button data-accion="borrar-actividad" data-id="${a.id}">Borrar</button>
        </div>
      </div>`;
  }).join("");
}

function pintarResumen() {
  const contenedor = document.getElementById("resumen-materias");

  if (!datos.materias.length) {
    contenedor.innerHTML = "<p>Aún no hay materias.</p>";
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
      mensaje = "Ya alcanzaste la nota mínima.";
      clase = "verde";
    } else {
      mensaje = `Necesitas ${r.notaNecesaria.toFixed(1)} en lo que queda.`;
    }

    return `
      <div class="tarjeta ${clase}">
        <h3>${escapar(m.nombre)}</h3>
        <p>Nota mínima: ${m.notaMinima}</p>
        <p>Pendientes: ${r.pendientes} · Entregadas: ${r.entregadas} · Calificadas: ${r.calificadas}</p>
        <p>Acumulado: ${r.acumulado.toFixed(1)} · Peso restante: ${r.pesoRestante}%</p>
        <p><strong>${mensaje}</strong></p>
        <button data-accion="borrar-materia" data-id="${m.id}">Borrar materia</button>
      </div>`;
  }).join("");
}

document.getElementById("form-materia").addEventListener("submit", e => {
  e.preventDefault();
  datos.materias.push({
    id: siguienteId(datos.materias),
    nombre: document.getElementById("materia-nombre").value.trim(),
    notaMinima: Number(document.getElementById("materia-minima").value)
  });
  e.target.reset();
  guardarYPintar();
});

document.getElementById("form-actividad").addEventListener("submit", e => {
  e.preventDefault();
  const materiaId = Number(document.getElementById("actividad-materia").value);
  const estado = document.getElementById("actividad-estado").value;
  const notaTexto = document.getElementById("actividad-nota").value;

  if (!materiaId) {
    alert("Primero agrega una materia.");
    return;
  }
  if (estado === "calificada" && notaTexto === "") {
    alert("Una actividad calificada necesita su nota.");
    return;
  }

  datos.actividades.push({
    id: siguienteId(datos.actividades),
    materiaId,
    nombre: document.getElementById("actividad-nombre").value.trim(),
    tipo: document.getElementById("actividad-tipo").value,
    entrega: document.getElementById("actividad-entrega").value,
    peso: Number(document.getElementById("actividad-peso").value),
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