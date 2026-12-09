package es.iesjuanbosco.incidenciascentro.repository;

import es.iesjuanbosco.incidenciascentro.entity.Incidencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface IncidenciaRepository extends JpaRepository<Incidencia,Long> {
}
