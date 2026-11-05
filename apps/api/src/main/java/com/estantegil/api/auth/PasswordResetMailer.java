package com.estantegil.api.auth;

/** Envia links de senha. Implementações nunca devem registrar o link em log. */
public interface PasswordResetMailer {
    void send(String email, String firstName, String link, int minutes);

    /** Convite para quem entra na equipe criar a primeira senha. */
    void sendInvite(String email, String firstName, String link, int hours);

    /** false quando não há SMTP: a bibliotecária precisa entregar o convite pessoalmente. */
    boolean sendsEmail();
}
