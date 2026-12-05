package com.tablero.tablero.modelo;

import jakarta.persistence.Embeddable;

@Embeddable
public class Categoria {
    private String tipo;
    private double peso;
    private Integer cantidad;

    public Categoria() {}

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public double getPeso() { return peso; }
    public void setPeso(double peso) { this.peso = peso; }
    public Integer getCantidad() { return cantidad; }
    public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
}