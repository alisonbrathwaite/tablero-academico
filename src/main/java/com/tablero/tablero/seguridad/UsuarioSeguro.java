package com.tablero.tablero.seguridad;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

public class UsuarioSeguro extends User {

    private final Long id;

    public UsuarioSeguro(Long id, String nombre, String claveHash) {
        super(nombre, claveHash, AuthorityUtils.NO_AUTHORITIES);
        this.id = id;
    }

    public Long getId() {
        return id;
    }
}