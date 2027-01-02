package com.tablero.tablero.modelo;

import java.util.List;

public class Vistas {

    public record ClaseDto(String fecha, String estado) {}

    public record ResumenAsistencia(int total, int asistidas, int faltas, int pendientes,
                                    double porcentaje, double peso, double puntos,
                                    double puntosPosibles) {}

    public record ResumenMateria(Long materiaId, int pendientes, int entregadas, int calificadas,
                                 double acumulado, double pesoEvaluado, double pesoRestante,
                                 Double promedio, Double notaNecesaria, boolean enRiesgo,
                                 ResumenAsistencia asistencia, List<ClaseDto> clases) {}

    public record Datos(List<Materia> materias, List<Actividad> actividades,
                        List<ResumenMateria> resumenes, List<Adjunto> adjuntos) {}
}