package com.tablero.tablero.repositorio;

import com.tablero.tablero.modelo.Adjunto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface AdjuntoRepository extends JpaRepository<Adjunto, Long> {

    List<Adjunto> findByUsuarioIdOrderByIdAsc(Long usuarioId);

    List<Adjunto> findByActividadIdIn(Collection<Long> actividadIds);

    long countByActividadId(Long actividadId);

    @Query("select coalesce(sum(a.tamano), 0L) from Adjunto a where a.usuarioId = :usuarioId")
    long totalTamano(@Param("usuarioId") Long usuarioId);
}