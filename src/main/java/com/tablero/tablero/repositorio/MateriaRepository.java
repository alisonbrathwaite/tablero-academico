package com.tablero.tablero.repositorio;

import com.tablero.tablero.modelo.Materia;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MateriaRepository extends JpaRepository<Materia, Long> {
}