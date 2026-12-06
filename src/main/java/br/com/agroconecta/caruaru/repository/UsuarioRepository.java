package br.com.agroconecta.caruaru.repository;

import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<Usuario> findByPerfil(PerfilUsuario perfil);
    List<Usuario> findByPerfilAndAtivoTrue(PerfilUsuario perfil);
    List<Usuario> findByAtivoTrue();
}
