package es.iesjuanbosco.incidenciascentro.controller;

import es.iesjuanbosco.incidenciascentro.dto.RoleUpdateRequest;
import es.iesjuanbosco.incidenciascentro.entity.Usuario;
import es.iesjuanbosco.incidenciascentro.repository.UsuarioRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //GET -> http://localhost:8080/usuarios
    @GetMapping
    public ResponseEntity<List<Usuario>> findAll(){
        return ResponseEntity.ok(usuarioRepository.findAll());
    }
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //GET -> http://localhost:8080/usuarios/id
    @GetMapping("/{id}")
    public ResponseEntity<Usuario> findById(@PathVariable Long id){
        return usuarioRepository.findById(id).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //POST -> http://localhost:8080/usuarios
    @PostMapping
    public ResponseEntity<Usuario> createUsuario(@RequestBody Usuario usuario){
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioRepository.save(usuario));
    }
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //DELETE -> http://localhost:8080/usuarios/id
    @DeleteMapping("/{id}")
    public ResponseEntity<Usuario> deleteUsuario(@PathVariable Long id){
        if (!usuarioRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        usuarioRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //PUT -> http://localhost:8080/usuarios/id
    @PutMapping("/{id}")
    public ResponseEntity<Usuario> updateUsuario(@PathVariable Long id, @RequestBody Usuario usuario){
        return usuarioRepository.findById(id).map(u ->{
            u.setId(id);
            return ResponseEntity.ok(usuarioRepository.save(usuario));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    //PATCH -> http://localhost:8080/usuarios/id/roles
    @PatchMapping("/{id}/roles")
    public ResponseEntity<Usuario> modifyRoles(@PathVariable Long id, @Valid @RequestBody RoleUpdateRequest request){
        return usuarioRepository.findById(id).map(u ->{
            u.setRoles(request.roles());
            return ResponseEntity.ok(usuarioRepository.save(u));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
}
