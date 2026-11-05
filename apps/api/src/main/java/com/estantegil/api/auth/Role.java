package com.estantegil.api.auth;

/** Perfis do produto: monitoria atende e publica avisos; a bibliotecária também cuida do acervo. */
public enum Role {
    STUDENT,
    MONITOR,
    LIBRARIAN;

    public boolean isStaff() {
        return this != STUDENT;
    }
}
