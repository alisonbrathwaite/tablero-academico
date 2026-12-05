package com.tablero.tablero.modelo;

import jakarta.persistence.*;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
public class Actividad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long materiaId;
    private String nombre;
    private String tipo;
    private String entrega;
    private Double nota;
    private String estado;

    public Actividad() {}

    public String getUrgencia() {
        try {
            long horas = Duration.between(LocalDateTime.now(), LocalDate.parse(entrega).atStartOfDay()).toHours();
            if (horas < 48) return "rojo";
            if (horas < 24 * 7) return "amarillo";
            return "verde";
        } catch (Exception e) {
            return "verde";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getMateriaId() { return materiaId; }
    public void setMateriaId(Long materiaId) { this.materiaId = materiaId; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getEntrega() { return entrega; }
    public void setEntrega(String entrega) { this.entrega = entrega; }
    public Double getNota() { return nota; }
    public void setNota(Double nota) { this.nota = nota; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
}