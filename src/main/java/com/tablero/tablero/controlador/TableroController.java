package com.tablero.tablero.controlador;

import com.tablero.tablero.modelo.Actividad;
import com.tablero.tablero.modelo.Materia;
import com.tablero.tablero.modelo.Vistas.Datos;
import com.tablero.tablero.servicio.TableroService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class TableroController {

    private final TableroService servicio;

    public TableroController(TableroService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/datos")
    public Datos datos() {
        return servicio.obtenerDatos();
    }

    @PostMapping("/materias")
    public Materia crearMateria(@RequestBody Materia materia) {
        return servicio.crearMateria(materia);
    }

    @DeleteMapping("/materias/{id}")
    public void borrarMateria(@PathVariable("id") Long id) {
        servicio.borrarMateria(id);
    }

    @PutMapping("/materias/{id}/parciales")
    public Materia ajustarParciales(@PathVariable("id") Long id,
                                    @RequestParam("cantidad") int cantidad) {
        return servicio.ajustarParciales(id, cantidad);
    }

    @PutMapping("/materias/{id}/clases/{fecha}")
    public Materia marcarClase(@PathVariable("id") Long id,
                               @PathVariable("fecha") String fecha,
                               @RequestParam("estado") String estado) {
        return servicio.marcarClase(id, fecha, estado);
    }

    @PostMapping("/materias/{id}/marcar-pasadas")
    public Materia marcarPasadas(@PathVariable("id") Long id) {
        return servicio.marcarPasadas(id);
    }

    @PostMapping("/actividades")
    public Actividad crearActividad(@RequestBody Actividad actividad) {
        return servicio.crearActividad(actividad);
    }

    @PutMapping("/actividades/{id}/estado")
    public Actividad cambiarEstado(@PathVariable("id") Long id,
                                   @RequestParam("estado") String estado) {
        return servicio.cambiarEstado(id, estado);
    }

    @PutMapping("/actividades/{id}/nota")
    public Actividad calificar(@PathVariable("id") Long id,
                               @RequestParam("valor") double valor) {
        return servicio.calificar(id, valor);
    }

    @DeleteMapping("/actividades/{id}")
    public void borrarActividad(@PathVariable("id") Long id) {
        servicio.borrarActividad(id);
    }
}