package com.tablero.tablero.modelo;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Entity
public class Materia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;
    private double notaMinima;
    private Long usuarioId;

    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    private List<Categoria> categorias = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    private Set<Integer> dias = new HashSet<>();

    private String inicio;
    private Integer semanas;

    @ElementCollection(fetch = FetchType.EAGER)
    @MapKeyColumn(name = "fecha")
    @Column(name = "estado")
    private Map<String, String> registro = new HashMap<>();

    public Materia() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public double getNotaMinima() { return notaMinima; }
    public void setNotaMinima(double notaMinima) { this.notaMinima = notaMinima; }
    public List<Categoria> getCategorias() { return categorias; }
    public void setCategorias(List<Categoria> categorias) {
        this.categorias = categorias == null ? new ArrayList<>() : categorias;
    }
    public Set<Integer> getDias() { return dias; }
    public void setDias(Set<Integer> dias) {
        this.dias = dias == null ? new HashSet<>() : dias;
    }
    public String getInicio() { return inicio; }
    public void setInicio(String inicio) { this.inicio = inicio; }
    public Integer getSemanas() { return semanas; }
    public void setSemanas(Integer semanas) { this.semanas = semanas; }
    public Map<String, String> getRegistro() { return registro; }
    public void setRegistro(Map<String, String> registro) {
        this.registro = registro == null ? new HashMap<>() : registro;
    }

    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }
}