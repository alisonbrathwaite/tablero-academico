const CLAVE = "tablero-academico";

function cargar() {
  const crudo = localStorage.getItem(CLAVE);
  return crudo ? JSON.parse(crudo) : { materias: [], actividades: [] };
}

function guardar(datos) {
  localStorage.setItem(CLAVE, JSON.stringify(datos));
}

function exportar(datos) {
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "tablero-academico.json";
  a.click();
}

function importar(archivo, alTerminar) {
  const lector = new FileReader();
  lector.onload = () => alTerminar(JSON.parse(lector.result));
  lector.readAsText(archivo);
}
