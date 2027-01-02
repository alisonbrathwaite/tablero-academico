package com.tablero.tablero.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class AdjuntoContenido {

    @Id
    private Long id;

    @Column(length = 10_000_000)
    private byte[] datos;

    public AdjuntoContenido() {}

    public AdjuntoContenido(Long id, byte[] datos) {
        this.id = id;
        this.datos = datos;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public byte[] getDatos() { return datos; }
    public void setDatos(byte[] datos) { this.datos = datos; }
}