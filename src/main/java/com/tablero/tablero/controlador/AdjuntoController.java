package com.tablero.tablero.controlador;

import com.tablero.tablero.modelo.Adjunto;
import com.tablero.tablero.seguridad.UsuarioSeguro;
import com.tablero.tablero.servicio.AdjuntoService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api")
public class AdjuntoController {

    private final AdjuntoService servicio;

    public AdjuntoController(AdjuntoService servicio) {
        this.servicio = servicio;
    }

    @PostMapping("/actividades/{id}/adjuntos")
    public Adjunto subir(@PathVariable("id") Long id,
                         @RequestParam("archivo") MultipartFile archivo,
                         @AuthenticationPrincipal UsuarioSeguro u) throws IOException {
        return servicio.subir(id, archivo.getOriginalFilename(), archivo.getBytes(), u.getId());
    }

    @GetMapping("/adjuntos/{id}")
    public ResponseEntity<byte[]> descargar(@PathVariable("id") Long id,
                                            @AuthenticationPrincipal UsuarioSeguro u) {
        AdjuntoService.Descarga d = servicio.descargar(id, u.getId());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.tipoMime()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(d.nombre(), StandardCharsets.UTF_8).build().toString())
                .body(d.datos());
    }

    @DeleteMapping("/adjuntos/{id}")
    public void borrar(@PathVariable("id") Long id, @AuthenticationPrincipal UsuarioSeguro u) {
        servicio.borrar(id, u.getId());
    }
}