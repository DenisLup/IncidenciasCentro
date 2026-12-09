package es.iesjuanbosco.incidenciascentro.controller;

import es.iesjuanbosco.incidenciascentro.entity.Incidencia;
import es.iesjuanbosco.incidenciascentro.entity.Usuario;
import es.iesjuanbosco.incidenciascentro.entity.enums.Estado;
import es.iesjuanbosco.incidenciascentro.repository.IncidenciaRepository;
import es.iesjuanbosco.incidenciascentro.repository.UsuarioRepository;
import jakarta.persistence.criteria.CriteriaBuilder;
import org.apache.coyote.Response;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@RestController
@RequestMapping("/incidencias")
public class IncidenciaController {
    // Como tenemos la restricción de que los usuarios normales no pueden ver las incidencias de los demás
    // tenemos que mapear también la IP del usuario para ver que incidencias puede y no puede ver

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private IncidenciaRepository incidenciaRepository;

    // Dentro del metodo findAll() tenemos que mapear la IP del usuario para ver cual es el rol del usuario
    // y que consulte lo que se le permita
    //GET -> http://localhost:8080/incidencias/usuarios/idUsuario
    @GetMapping("/usuarios/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_TECNICO','ROLE_USER')")
    public ResponseEntity<List<Incidencia>> findAll(@PathVariable("id") Long idUsuario, Authentication authentication){
        Usuario usuario = usuarioRepository.findByEmail(authentication.getName()).orElse(null);
        if (usuario == null) {
            return ResponseEntity.notFound().build();
        }
        return hasElevatedRole(authentication)
                ? ResponseEntity.ok(incidenciaRepository.findAll())
                : ResponseEntity.ok(usuario.getIncidencias());
    }
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_TECNICO','ROLE_USER')")
    //GET -> http://localhost:8080/incidencias/id/usuarios/idUsuario
    @GetMapping("/{id}/usuarios/{idUsuario}")
    public ResponseEntity<Incidencia> findById(
            @PathVariable("id") Long idIncidencia, @PathVariable Long idUsuario, Authentication authentication){
        List<Incidencia> incidenciasUsuario = findAll(idUsuario, authentication).getBody();

        if (incidenciasUsuario == null) {
            return ResponseEntity.notFound().build();
        }
        return incidenciasUsuario.stream()
                .filter(incidencia -> Objects.equals(incidencia.getId(), idIncidencia))
                .findFirst()
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_TECNICO','ROLE_USER')")
    //POST -> http://localhost:8080/incidencias
    @PostMapping("/{idUsuario}")
    public ResponseEntity<Incidencia> createIncidencia(@PathVariable Long idUsuario,@RequestBody Incidencia incidencia,
                                                        Authentication authentication){
        Usuario actual = usuarioRepository.findByEmail(authentication.getName()).orElse(null);
        if (actual == null) {
            return ResponseEntity.notFound().build();
        }
        if (!actual.getId().equals(idUsuario) && !hasRole(authentication, "ROLE_ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        Usuario u = usuarioRepository.findById(idUsuario).orElse(null);
        if (u == null) {
            return ResponseEntity.notFound().build();
        }
        incidencia.setUsuario(u);
        return ResponseEntity.status(HttpStatus.CREATED).body(incidenciaRepository.save(incidencia));
    }

    private boolean hasElevatedRole(Authentication authentication) {
        return hasRole(authentication, "ROLE_ADMIN") || hasRole(authentication, "ROLE_TECNICO");
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals(role));
    }

    //DELETE -> http://localhost:8080/incidencias/id
    // Solo los usuarios con rol ADMIN pueden borrar incidencias
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @DeleteMapping("/{id}/usuarios/{idUsuario}")
    public ResponseEntity<Incidencia> deleteIncidencia(@PathVariable Long id, @PathVariable Long idUsuario){
        if(!incidenciaRepository.existsById(id)){
            return ResponseEntity.notFound().build();
        }
        Optional<Incidencia> incidencia = incidenciaRepository.findById(id);
        usuarioRepository.findById(idUsuario).map(u -> {
            incidencia.ifPresent(value -> u.getIncidencias().remove(value));
            return ResponseEntity.ok(usuarioRepository.save(u));
        }).orElseGet(()-> ResponseEntity.notFound().build() );
        incidenciaRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    //PUT -> http://localhost:8080/incidencias/id
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Incidencia> updateIncidencia(@PathVariable Long id, @RequestBody Incidencia incidencia){
        return incidenciaRepository.findById(id).map(existing -> {
            existing.setTitulo(incidencia.getTitulo());
            existing.setDescripcion(incidencia.getDescripcion());
            if (incidencia.getEstado() != null) {
                existing.setEstado(incidencia.getEstado());
            }
            return ResponseEntity.ok(incidenciaRepository.save(existing));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
    //PATCH -> http://localhost:8080/incidencias/id/estado
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_TECNICO')")
    // Los ADMIN y los TÉCNICOS pueden modificar el estado de una incidencia
    // Modificar la incidencia entera solo pueden los ADMIN

    @PatchMapping("/{id}/estado")
    public ResponseEntity<Incidencia> modifyEstado(@PathVariable Long id, @RequestBody Estado estado){
        return incidenciaRepository.findById(id).map(incidencia -> {
            incidencia.setEstado(estado);
            return ResponseEntity.ok(incidenciaRepository.save(incidencia));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
}
