package com.estantegil.api;

import com.estantegil.api.auth.PasswordResetMailer;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/** Guarda os e-mails "enviados" para os testes lerem o link. */
public class CapturingMailer implements PasswordResetMailer {
    public record Sent(String email, String firstName, String link, boolean invite) {}

    final List<Sent> sent = new CopyOnWriteArrayList<>();
    volatile boolean configured = true;

    @Override
    public void send(String email, String firstName, String link, int minutes) {
        sent.add(new Sent(email, firstName, link, false));
    }

    @Override
    public void sendInvite(String email, String firstName, String link, int hours) {
        sent.add(new Sent(email, firstName, link, true));
    }

    @Override
    public boolean sendsEmail() {
        return configured;
    }
}
