package com.tablero.tablero.servicio;

import com.tablero.tablero.modelo.Usuario;
import com.tablero.tablero.repositorio.UsuarioRepository;
import com.tablero.tablero.seguridad.UsuarioSeguro;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

@Service
public class CuentaService implements UserDetailsService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;

    public CuentaService(UsuarioRepository usuarios, PasswordEncoder codificador) {
        this.usuarios = usuarios;
        this.codificador = codificador;
    }

    public static String normalizar(String nombre) {
        return nombre == null ? "" : nombre.trim().toLowerCase();
    }

    @Override
    public UserDetails loadUserByUsername(String nombre) throws UsernameNotFoundException {
        Usuario u = usuarios.findByNombre(normalizar(nombre))
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
        return new UsuarioSeguro(u.getId(), u.getNombre(), u.getClaveHash());
    }

    @Transactional
    public void registrar(String nombreCrudo, String clave) {
        String nombre = normalizar(nombreCrudo);
        if (!nombre.matches("[a-z0-9_.]{3,30}")) {
            throw new ReglaNegocioException(
                    "El usuario debe tener entre 3 y 30 caracteres entre letras, números, punto o guion bajo.");
        }
        if (clave == null || clave.length() < 8 || clave.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ReglaNegocioException("La contraseña debe tener al menos 8 caracteres.");
        }
        if (usuarios.existsByNombre(nombre)) {
            throw new ReglaNegocioException("Ese usuario ya existe.");
        }
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setClaveHash(codificador.encode(clave));
        usuarios.save(u);
    }
}