package com.tablero.tablero.servicio;

import com.tablero.tablero.modelo.*;
import com.tablero.tablero.modelo.Vistas.Datos;
import com.tablero.tablero.modelo.Vistas.ResumenMateria;
import com.tablero.tablero.repositorio.ActividadRepository;
import com.tablero.tablero.repositorio.MateriaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class TableroService {

    private static final Set<String> TIPOS =
            Set.of("parcial", "tarea", "proyecto", "semestral", "asistencia");
    private static final Set<String> ESTADOS_CLASE =
            Set.of("pendiente", "asistio", "falto", "sin-clase");
    private static final Set<String> ESTADOS_ACTIVIDAD =
            Set.of("pendiente", "entregada", "calificada");

    private final MateriaRepository materias;
    private final ActividadRepository actividades;
    private final CalculoService calculo;
    private final AdjuntoService adjuntos;

    public TableroService(MateriaRepository materias, ActividadRepository actividades,
                          CalculoService calculo, AdjuntoService adjuntos) {
        this.materias = materias;
        this.actividades = actividades;
        this.calculo = calculo;
        this.adjuntos = adjuntos;
    }

    @Transactional(readOnly = true)
    public Datos obtenerDatos(Long usuarioId) {
        List<Materia> listaMaterias = materias.findByUsuarioId(usuarioId).stream()
                .sorted(Comparator.comparing(Materia::getId)).toList();
        List<Long> ids = listaMaterias.stream().map(Materia::getId).toList();
        List<Actividad> listaActividades = ids.isEmpty()
                ? List.<Actividad>of()
                : actividades.findByMateriaIdIn(ids).stream()
                        .sorted(Comparator.comparing(Actividad::getId)).toList();
        List<ResumenMateria> resumenes = listaMaterias.stream()
                .map(m -> calculo.resumenMateria(m, listaActividades)).toList();
        return new Datos(listaMaterias, listaActividades, resumenes, adjuntos.listar(usuarioId));
    }

    @Transactional
    public Materia crearMateria(Materia m, Long usuarioId) {
        if (m.getNombre() == null || m.getNombre().isBlank()) {
            throw new ReglaNegocioException("La materia necesita un nombre.");
        }
        if (m.getNotaMinima() < 0 || m.getNotaMinima() > 100) {
            throw new ReglaNegocioException("La nota mínima debe estar entre 0 y 100.");
        }

        double suma = 0;
        Set<String> vistos = new HashSet<>();
        for (Categoria c : m.getCategorias()) {
            if (c.getTipo() == null || !TIPOS.contains(c.getTipo()) || !vistos.add(c.getTipo())) {
                throw new ReglaNegocioException("Categoría no válida o repetida: " + c.getTipo());
            }
            if (c.getPeso() <= 0) {
                throw new ReglaNegocioException("Cada porcentaje debe ser mayor que 0.");
            }
            if (c.getTipo().equals("parcial")) {
                if (c.getCantidad() == null || c.getCantidad() < 1) c.setCantidad(1);
            } else {
                c.setCantidad(null);
            }
            suma += c.getPeso();
        }
        if (Math.round(suma * 100) / 100.0 != 100.0) {
            throw new ReglaNegocioException("Los porcentajes suman " + suma + "% y deben sumar 100%.");
        }

        boolean horarioCompleto = !m.getDias().isEmpty()
                && m.getInicio() != null && !m.getInicio().isBlank()
                && m.getSemanas() != null && m.getSemanas() > 0;
        if (horarioCompleto) {
            try {
                LocalDate.parse(m.getInicio());
            } catch (DateTimeParseException e) {
                throw new ReglaNegocioException("La fecha de inicio no es válida.");
            }
        } else {
            m.getDias().clear();
            m.setInicio(null);
            m.setSemanas(null);
        }
        if (calculo.categoriaDe(m, "asistencia") != null && !horarioCompleto) {
            throw new ReglaNegocioException(
                    "Para llevar la asistencia necesito los días de clase, el primer día y las semanas del semestre.");
        }

        m.setId(null);
        m.setUsuarioId(usuarioId);
        m.getRegistro().clear();
        return materias.save(m);
    }

    @Transactional
    public void borrarMateria(Long id, Long usuarioId) {
        buscarMateria(id, usuarioId);
        adjuntos.borrarDeActividades(
                actividades.findByMateriaId(id).stream().map(Actividad::getId).toList());
        actividades.deleteByMateriaId(id);
        materias.deleteById(id);
    }

    @Transactional
    public Materia ajustarParciales(Long id, int cantidad, Long usuarioId) {
        Materia m = buscarMateria(id, usuarioId);
        Categoria cat = calculo.categoriaDe(m, "parcial");
        if (cat == null) {
            throw new ReglaNegocioException("Esta materia no tiene parciales.");
        }
        long hechos = actividades.findByMateriaId(id).stream()
                .filter(a -> a.getTipo().equals("parcial")).count();
        long minimo = Math.max(1, hechos);
        if (cantidad < minimo) {
            throw new ReglaNegocioException("La cantidad debe ser un entero de " + minimo + " en adelante.");
        }
        cat.setCantidad(cantidad);
        return materias.save(m);
    }

    @Transactional
    public Materia marcarClase(Long id, String fecha, String estado, Long usuarioId) {
        Materia m = buscarMateria(id, usuarioId);
        if (!ESTADOS_CLASE.contains(estado)) {
            throw new ReglaNegocioException("Estado de clase no válido.");
        }
        if (!calculo.clasesDe(m).contains(fecha)) {
            throw new ReglaNegocioException("Esa fecha no es una clase de la materia.");
        }
        if (estado.equals("pendiente")) {
            m.getRegistro().remove(fecha);
        } else {
            m.getRegistro().put(fecha, estado);
        }
        return materias.save(m);
    }

    @Transactional
    public Materia marcarPasadas(Long id, Long usuarioId) {
        Materia m = buscarMateria(id, usuarioId);
        String hoy = LocalDate.now().toString();
        for (String fecha : calculo.clasesDe(m)) {
            if (fecha.compareTo(hoy) <= 0) {
                m.getRegistro().putIfAbsent(fecha, "asistio");
            }
        }
        return materias.save(m);
    }

    @Transactional
    public Actividad crearActividad(Actividad a, Long usuarioId) {
        if (a.getMateriaId() == null) {
            throw new ReglaNegocioException("Falta la materia.");
        }
        Materia m = buscarMateria(a.getMateriaId(), usuarioId);
        if (a.getNombre() == null || a.getNombre().isBlank()) {
            throw new ReglaNegocioException("La actividad necesita un nombre.");
        }
        Categoria cat = calculo.categoriaDe(m, a.getTipo());
        if (cat == null || a.getTipo().equals("asistencia")) {
            throw new ReglaNegocioException("Esa materia no tiene ese tipo de actividad.");
        }
        try {
            LocalDate.parse(a.getEntrega());
        } catch (Exception e) {
            throw new ReglaNegocioException("La fecha de entrega no es válida.");
        }

        String estado = a.getEstado() == null ? "pendiente" : a.getEstado();
        if (!ESTADOS_ACTIVIDAD.contains(estado)) {
            throw new ReglaNegocioException("Estado de actividad no válido.");
        }
        if (estado.equals("calificada")) {
            validarNota(a.getNota());
        } else {
            a.setNota(null);
        }
        a.setEstado(estado);

        long existentes = actividades.findByMateriaId(m.getId()).stream()
                .filter(x -> x.getTipo().equals(a.getTipo())).count();
        if (a.getTipo().equals("parcial") && existentes >= cat.getCantidad()) {
            throw new ReglaNegocioException("Ya registraste los " + cat.getCantidad()
                    + " parciales. Si hubo más, ajusta la cantidad en la materia.");
        }
        if ((a.getTipo().equals("proyecto") || a.getTipo().equals("semestral")) && existentes >= 1) {
            throw new ReglaNegocioException("Esta materia ya tiene su " + a.getTipo() + ".");
        }

        a.setId(null);
        return actividades.save(a);
    }

    @Transactional
    public Actividad cambiarEstado(Long id, String estado, Long usuarioId) {
        Actividad a = buscarActividad(id, usuarioId);
        if (!estado.equals("pendiente") && !estado.equals("entregada")) {
            throw new ReglaNegocioException("Solo puedes marcar una actividad como pendiente o entregada.");
        }
        a.setEstado(estado);
        a.setNota(null);
        return actividades.save(a);
    }

    @Transactional
    public Actividad calificar(Long id, double valor, Long usuarioId) {
        Actividad a = buscarActividad(id, usuarioId);
        validarNota(valor);
        a.setNota(valor);
        a.setEstado("calificada");
        return actividades.save(a);
    }

    @Transactional
    public void borrarActividad(Long id, Long usuarioId) {
        buscarActividad(id, usuarioId);
        adjuntos.borrarDeActividades(List.of(id));
        actividades.deleteById(id);
    }

    private void validarNota(Double nota) {
        if (nota == null || nota < 0 || nota > 100) {
            throw new ReglaNegocioException("La nota debe estar entre 0 y 100.");
        }
    }

    private Materia buscarMateria(Long id, Long usuarioId) {
        Materia m = materias.findById(id)
                .orElseThrow(() -> new ReglaNegocioException("La materia no existe."));
        if (!usuarioId.equals(m.getUsuarioId())) {
            throw new ReglaNegocioException("La materia no existe.");
        }
        return m;
    }

    private Actividad buscarActividad(Long id, Long usuarioId) {
        Actividad a = actividades.findById(id)
                .orElseThrow(() -> new ReglaNegocioException("La actividad no existe."));
        buscarMateria(a.getMateriaId(), usuarioId);
        return a;
    }
}