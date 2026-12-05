package com.tablero.tablero.servicio;

import com.tablero.tablero.modelo.*;
import com.tablero.tablero.modelo.Vistas.ClaseDto;
import com.tablero.tablero.modelo.Vistas.ResumenAsistencia;
import com.tablero.tablero.modelo.Vistas.ResumenMateria;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class CalculoService {

    public Categoria categoriaDe(Materia materia, String tipo) {
        return materia.getCategorias().stream()
                .filter(c -> c.getTipo().equals(tipo))
                .findFirst()
                .orElse(null);
    }

    public List<String> clasesDe(Materia m) {
        List<String> clases = new ArrayList<>();
        if (m.getDias().isEmpty() || m.getInicio() == null || m.getSemanas() == null) {
            return clases;
        }
        LocalDate inicio = LocalDate.parse(m.getInicio());
        for (int i = 0; i < m.getSemanas() * 7; i++) {
            LocalDate fecha = inicio.plusDays(i);
            int dia = fecha.getDayOfWeek().getValue() % 7;
            if (m.getDias().contains(dia)) {
                clases.add(fecha.toString());
            }
        }
        return clases;
    }

    public ResumenAsistencia resumenAsistencia(Materia m) {
        Categoria cat = categoriaDe(m, "asistencia");
        double peso = cat == null ? 0 : cat.getPeso();
        List<String> validas = clasesDe(m).stream()
                .filter(f -> !"sin-clase".equals(m.getRegistro().get(f)))
                .toList();
        int total = validas.size();
        int asistidas = (int) validas.stream().filter(f -> "asistio".equals(m.getRegistro().get(f))).count();
        int faltas = (int) validas.stream().filter(f -> "falto".equals(m.getRegistro().get(f))).count();
        double porcentaje = total == 0 ? 0 : 100.0 * asistidas / total;
        double puntos = total == 0 ? 0 : peso * asistidas / total;
        double posibles = total == 0 ? 0 : peso * (total - faltas) / total;
        return new ResumenAsistencia(total, asistidas, faltas, total - asistidas - faltas,
                porcentaje, peso, puntos, posibles);
    }

    public ResumenMateria resumenMateria(Materia m, List<Actividad> todas) {
        List<Actividad> propias = todas.stream()
                .filter(a -> a.getMateriaId().equals(m.getId()))
                .toList();
        double acumulado = 0;
        double pesoEvaluado = 0;

        for (Categoria cat : m.getCategorias()) {
            if (cat.getTipo().equals("asistencia")) continue;
            List<Actividad> calificadas = propias.stream()
                    .filter(a -> a.getTipo().equals(cat.getTipo()) && "calificada".equals(a.getEstado()))
                    .toList();
            if (calificadas.isEmpty()) continue;
            double suma = calificadas.stream().mapToDouble(Actividad::getNota).sum();

            if (cat.getTipo().equals("parcial")) {
                int cantidad = cat.getCantidad() == null ? 1 : cat.getCantidad();
                acumulado += suma / cantidad * cat.getPeso() / 100;
                pesoEvaluado += cat.getPeso() * calificadas.size() / cantidad;
            } else {
                acumulado += suma / calificadas.size() * cat.getPeso() / 100;
                pesoEvaluado += cat.getPeso();
            }
        }

        ResumenAsistencia asistencia = null;
        if (!clasesDe(m).isEmpty()) {
            asistencia = resumenAsistencia(m);
            acumulado += asistencia.puntos();
            pesoEvaluado += asistencia.peso() * (asistencia.asistidas() + asistencia.faltas())
                    / Math.max(1, asistencia.total());
        }

        double pesoRestante = Math.max(0, 100 - pesoEvaluado);
        Double notaNecesaria = pesoRestante > 0.0001
                ? (m.getNotaMinima() - acumulado) / pesoRestante * 100
                : null;
        Double promedio = pesoEvaluado > 0 ? acumulado / pesoEvaluado * 100 : null;

        int pendientes = (int) propias.stream().filter(a -> "pendiente".equals(a.getEstado())).count();
        int entregadas = (int) propias.stream().filter(a -> "entregada".equals(a.getEstado())).count();
        int totalCalificadas = (int) propias.stream().filter(a -> "calificada".equals(a.getEstado())).count();

        List<ClaseDto> clases = clasesDe(m).stream()
                .map(f -> new ClaseDto(f, m.getRegistro().getOrDefault(f, "pendiente")))
                .toList();

        return new ResumenMateria(m.getId(), pendientes, entregadas, totalCalificadas,
                acumulado, pesoEvaluado, pesoRestante, promedio, notaNecesaria,
                notaNecesaria != null && notaNecesaria > 100, asistencia, clases);
    }
}