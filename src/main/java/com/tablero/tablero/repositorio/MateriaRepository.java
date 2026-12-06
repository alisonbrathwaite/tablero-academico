package com.tablero.tablero.repositorio;

import com.tablero.tablero.modelo.Materia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MateriaRepository extends JpaRepository<Materia, Long> {
    List<Materia> findByUsuarioId(Long usuarioId);
}