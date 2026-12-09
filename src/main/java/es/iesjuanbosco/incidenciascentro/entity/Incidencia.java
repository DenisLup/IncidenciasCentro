package es.iesjuanbosco.incidenciascentro.entity;

import es.iesjuanbosco.incidenciascentro.entity.enums.Estado;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor

@Entity
public class Incidencia {
    // Va a tener la estructura de la incidencia
    // Atributos: ID, titulo, descripción de la incidencia, fecha de creacion, estado y autor
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String titulo;

    @Column(nullable = false, length = 100)
    private String descripcion;

    @CreationTimestamp
    @Column(nullable = false)
    private LocalDate fechaCreacion;

    @Column(nullable = false)
    private Estado estado;

    //Relación con la entidad Usuario:
    //Un usuario puede reportar una o varias incidencias (teniendo en cuenta que solo puede acceder a las suyas si es USER)
    //Si es TECNICO o ADMIN entonces puede acceder a todas
    //Teniendo en cuenta que el técnico se va a volver loco viendo incidencias repetidas establezco una relación 1:N

    @ManyToOne
    private Usuario usuario;

}
