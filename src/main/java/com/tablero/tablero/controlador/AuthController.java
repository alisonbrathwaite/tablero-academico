package com.tablero.tablero.controlador;

import com.tablero.tablero.seguridad.UsuarioSeguro;
import com.tablero.tablero.servicio.CuentaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record Credenciales(String usuario, String clave) {}

    private final SecurityContextRepository repositorio = new HttpSessionSecurityContextRepository();
    private final AuthenticationManager autenticador;
    private final CuentaService cuentas;

    public AuthController(AuthenticationManager autenticador, CuentaService cuentas) {
        this.autenticador = autenticador;
        this.cuentas = cuentas;
    }

    @PostMapping("/registro")
    public Map<String, String> registro(@RequestBody Credenciales c,
                                        HttpServletRequest req, HttpServletResponse res) {
        cuentas.registrar(c.usuario(), c.clave());
        return iniciarSesion(c, req, res);
    }

    @PostMapping("/login")
    public Map<String, String> login(@RequestBody Credenciales c,
                                     HttpServletRequest req, HttpServletResponse res) {
        return iniciarSesion(c, req, res);
    }

    @PostMapping("/salir")
    public void salir(HttpServletRequest req) {
        SecurityContextHolder.clearContext();
        HttpSession sesion = req.getSession(false);
        if (sesion != null) {
            sesion.invalidate();
        }
    }

    @GetMapping("/yo")
    public ResponseEntity<Map<String, String>> yo(@AuthenticationPrincipal UsuarioSeguro u) {
        if (u == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(Map.of("usuario", u.getUsername()));
    }

    private Map<String, String> iniciarSesion(Credenciales c, HttpServletRequest req, HttpServletResponse res) {
        String nombre = CuentaService.normalizar(c.usuario());
        Authentication auth = autenticador.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(nombre, c.clave()));

        if (req.getSession(false) != null) {
            req.changeSessionId();
        }
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(auth);
        SecurityContextHolder.setContext(contexto);
        repositorio.saveContext(contexto, req, res);

        return Map.of("usuario", nombre);
    }
}