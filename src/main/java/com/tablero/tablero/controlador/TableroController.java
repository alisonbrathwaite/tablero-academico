package com.tablero.tablero.controlador;

import com.tablero.tablero.modelo.Actividad;
import com.tablero.tablero.modelo.Materia;
import com.tablero.tablero.modelo.Vistas.Datos;
import com.tablero.tablero.seguridad.UsuarioSeguro;
import com.tablero.tablero.servicio.TableroService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class TableroController {

    private final TableroService servicio;

    public TableroController(TableroService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/datos")
    public Datos datos(@AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.obtenerDatos(u.getId());
    }

    @PostMapping("/materias")
    public Materia crearMateria(@RequestBody Materia materia, @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.crearMateria(materia, u.getId());
    }

    @DeleteMapping("/materias/{id}")
    public void borrarMateria(@PathVariable("id") Long id, @AuthenticationPrincipal UsuarioSeguro u) {
        servicio.borrarMateria(id, u.getId());
    }

    @PutMapping("/materias/{id}/parciales")
    public Materia ajustarParciales(@PathVariable("id") Long id,
                                    @RequestParam("cantidad") int cantidad,
                                    @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.ajustarParciales(id, cantidad, u.getId());
    }

    @PutMapping("/materias/{id}/clases/{fecha}")
    public Materia marcarClase(@PathVariable("id") Long id,
                               @PathVariable("fecha") String fecha,
                               @RequestParam("estado") String estado,
                               @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.marcarClase(id, fecha, estado, u.getId());
    }

    @PostMapping("/materias/{id}/marcar-pasadas")
    public Materia marcarPasadas(@PathVariable("id") Long id, @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.marcarPasadas(id, u.getId());
    }

    @PostMapping("/actividades")
    public Actividad crearActividad(@RequestBody Actividad actividad, @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.crearActividad(actividad, u.getId());
    }

    @PutMapping("/actividades/{id}/estado")
    public Actividad cambiarEstado(@PathVariable("id") Long id,
                                   @RequestParam("estado") String estado,
                                   @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.cambiarEstado(id, estado, u.getId());
    }

    @PutMapping("/actividades/{id}/nota")
    public Actividad calificar(@PathVariable("id") Long id,
                               @RequestParam("valor") double valor,
                               @AuthenticationPrincipal UsuarioSeguro u) {
        return servicio.calificar(id, valor, u.getId());
    }

    @DeleteMapping("/actividades/{id}")
    public void borrarActividad(@PathVariable("id") Long id, @AuthenticationPrincipal UsuarioSeguro u) {
        servicio.borrarActividad(id, u.getId());
    }
}