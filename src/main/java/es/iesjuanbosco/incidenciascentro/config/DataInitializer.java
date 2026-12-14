package es.iesjuanbosco.incidenciascentro.config;

import es.iesjuanbosco.incidenciascentro.entity.Usuario;
import es.iesjuanbosco.incidenciascentro.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Crea las cuentas de usuarios_prueba.txt al arrancar si aún no existen.
 * No modifica cuentas existentes.
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        createIfMissing("admin@centro.es", "Admin123!", "ROLE_ADMIN");
        createIfMissing("tecnico@centro.es", "Tecnico123!", "ROLE_TECNICO");
        createIfMissing("usuario@centro.es", "Usuario123!", "ROLE_USER");
    }

    private void createIfMissing(String email, String password, String roles) {
        if (usuarioRepository.existsByEmail(email)) {
            return;
        }
        Usuario usuario = new Usuario();
        usuario.setEmail(email);
        usuario.setPassword(passwordEncoder.encode(password));
        usuario.setRoles(roles);
        usuario.setEnabled(true);
        usuarioRepository.save(usuario);
    }
}
