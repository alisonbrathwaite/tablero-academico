package com.tablero.tablero.repositorio;

import com.tablero.tablero.modelo.Actividad;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ActividadRepository extends JpaRepository<Actividad, Long> {
    List<Actividad> findByMateriaId(Long materiaId);

    List<Actividad> findByMateriaIdIn(Collection<Long> materiaIds);

    void deleteByMateriaId(Long materiaId);
}