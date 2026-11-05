package com.estantegil.api.auth;

/** Envia o link de recuperação. Implementações nunca devem registrar o link em log. */
public interface PasswordResetMailer {
    void send(String email, String firstName, String link, int minutes);
}
