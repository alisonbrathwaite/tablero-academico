package com.tablero.tablero.servicio;

import com.tablero.tablero.modelo.Actividad;
import com.tablero.tablero.modelo.Adjunto;
import com.tablero.tablero.modelo.AdjuntoContenido;
import com.tablero.tablero.modelo.Materia;
import com.tablero.tablero.repositorio.ActividadRepository;
import com.tablero.tablero.repositorio.AdjuntoContenidoRepository;
import com.tablero.tablero.repositorio.AdjuntoRepository;
import com.tablero.tablero.repositorio.MateriaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Service
public class AdjuntoService {

    public record Descarga(String nombre, String tipoMime, byte[] datos) {}

    private final AdjuntoRepository adjuntos;
    private final AdjuntoContenidoRepository contenidos;
    private final ActividadRepository actividades;
    private final MateriaRepository materias;
    private final long maxArchivo;
    private final int maxPorActividad;
    private final long maxTotalUsuario;

    public AdjuntoService(AdjuntoRepository adjuntos,
                          AdjuntoContenidoRepository contenidos,
                          ActividadRepository actividades,
                          MateriaRepository materias,
                          @Value("${adjuntos.max-archivo-bytes:5000000}") long maxArchivo,
                          @Value("${adjuntos.max-por-actividad:5}") int maxPorActividad,
                          @Value("${adjuntos.max-total-usuario-bytes:50000000}") long maxTotalUsuario) {
        this.adjuntos = adjuntos;
        this.contenidos = contenidos;
        this.actividades = actividades;
        this.materias = materias;
        this.maxArchivo = maxArchivo;
        this.maxPorActividad = maxPorActividad;
        this.maxTotalUsuario = maxTotalUsuario;
    }

    @Transactional(readOnly = true)
    public List<Adjunto> listar(Long usuarioId) {
        return adjuntos.findByUsuarioIdOrderByIdAsc(usuarioId);
    }

    @Transactional
    public Adjunto subir(Long actividadId, String nombreOriginal, byte[] datos, Long usuarioId) {
        verificarActividad(actividadId, usuarioId);

        if (datos == null || datos.length == 0) {
            throw new ReglaNegocioException("El archivo está vacío.");
        }
        if (datos.length > maxArchivo) {
            throw new ReglaNegocioException("El archivo pesa más de " + (maxArchivo / 1_000_000) + " MB.");
        }
        String tipo = detectarTipo(datos);
        if (tipo == null) {
            throw new ReglaNegocioException(
                    "Solo se aceptan archivos PDF, PNG o JPG. Si tu documento está en Word, guárdalo como PDF primero.");
        }
        if (adjuntos.countByActividadId(actividadId) >= maxPorActividad) {
            throw new ReglaNegocioException("Cada actividad admite hasta " + maxPorActividad + " archivos.");
        }
        if (adjuntos.totalTamano(usuarioId) + datos.length > maxTotalUsuario) {
            throw new ReglaNegocioException(
                    "Superaste tu espacio total de " + (maxTotalUsuario / 1_000_000) + " MB. Borra algún archivo.");
        }

        Adjunto a = new Adjunto();
        a.setActividadId(actividadId);
        a.setUsuarioId(usuarioId);
        a.setNombre(limpiarNombre(nombreOriginal, tipo));
        a.setTipo(tipo);
        a.setTamano(datos.length);
        a.setFecha(LocalDate.now().toString());
        a = adjuntos.save(a);

        contenidos.save(new AdjuntoContenido(a.getId(), datos));
        return a;
    }

    @Transactional(readOnly = true)
    public Descarga descargar(Long id, Long usuarioId) {
        Adjunto a = buscar(id, usuarioId);
        byte[] datos = contenidos.findById(id)
                .orElseThrow(() -> new ReglaNegocioException("El archivo no existe."))
                .getDatos();
        String mime = switch (a.getTipo()) {
            case "pdf" -> "application/pdf";
            case "png" -> "image/png";
            default -> "image/jpeg";
        };
        return new Descarga(a.getNombre(), mime, datos);
    }

    @Transactional
    public void borrar(Long id, Long usuarioId) {
        buscar(id, usuarioId);
        contenidos.deleteById(id);
        adjuntos.deleteById(id);
    }

    @Transactional
    public void borrarDeActividades(Collection<Long> actividadIds) {
        if (actividadIds.isEmpty()) return;
        List<Adjunto> lista = adjuntos.findByActividadIdIn(actividadIds);
        contenidos.deleteAllById(lista.stream().map(Adjunto::getId).toList());
        adjuntos.deleteAll(lista);
    }

    private Adjunto buscar(Long id, Long usuarioId) {
        Adjunto a = adjuntos.findById(id)
                .orElseThrow(() -> new ReglaNegocioException("El archivo no existe."));
        if (!usuarioId.equals(a.getUsuarioId())) {
            throw new ReglaNegocioException("El archivo no existe.");
        }
        return a;
    }

    private void verificarActividad(Long actividadId, Long usuarioId) {
        Actividad a = actividades.findById(actividadId)
                .orElseThrow(() -> new ReglaNegocioException("La actividad no existe."));
        Materia m = materias.findById(a.getMateriaId())
                .orElseThrow(() -> new ReglaNegocioException("La actividad no existe."));
        if (!usuarioId.equals(m.getUsuarioId())) {
            throw new ReglaNegocioException("La actividad no existe.");
        }
    }

    private String detectarTipo(byte[] d) {
        if (d.length >= 5 && d[0] == '%' && d[1] == 'P' && d[2] == 'D' && d[3] == 'F' && d[4] == '-') {
            return "pdf";
        }
        if (d.length >= 8 && (d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G'
                && d[4] == 0x0D && d[5] == 0x0A && d[6] == 0x1A && d[7] == 0x0A) {
            return "png";
        }
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        return null;
    }

    private String limpiarNombre(String original, String tipo) {
        String base = original == null ? "" : original.replace("\\", "/");
        base = base.substring(base.lastIndexOf('/') + 1).replaceAll("[^\\p{L}\\p{N}._ -]", "_").trim();
        if (base.isEmpty()) base = "documento";
        if (base.length() > 100) base = base.substring(0, 100);
        String minuscula = base.toLowerCase();
        boolean conExtension = minuscula.endsWith("." + tipo) || (tipo.equals("jpg") && minuscula.endsWith(".jpeg"));
        return conExtension ? base : base + "." + tipo;
    }
}