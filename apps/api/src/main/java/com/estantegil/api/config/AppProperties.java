package com.estantegil.api.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties("estantegil")
public record AppProperties(
        @DefaultValue Policy policy,
        @DefaultValue Auth auth,
        @DefaultValue Cors cors,
        @DefaultValue Bootstrap bootstrap,
        @DefaultValue Demo demo,
        @DefaultValue Mail mail) {

    /** Regras de empréstimo provisórias: precisam ser confirmadas com a escola. */
    public record Policy(
            @DefaultValue("2") int maxActive,
            @DefaultValue("7") int loanDays,
            @DefaultValue("24") int holdHours) {}

    public record Auth(
            @DefaultValue("5") int maxFailures,
            @DefaultValue("15") int lockMinutes,
            @DefaultValue("168") int sessionHours,
            @DefaultValue("12") int bcryptStrength) {}

    public record Cors(@DefaultValue List<String> allowedOrigins) {}

    /** Cria a primeira conta da equipe quando o banco ainda não tem nenhuma. */
    public record Bootstrap(
            String staffEmail, String staffPassword, @DefaultValue("Equipe da biblioteca") String staffName) {}

    /** Recuperação de senha por e-mail. O link aponta para {@code publicUrl}. */
    public record Mail(
            @DefaultValue("EstanteGil <nao-responda@estantegil.local>") String from,
            @DefaultValue("http://localhost:8080") String publicUrl,
            @DefaultValue("30") int resetMinutes) {}

    /**
     * Dados fictícios para a demonstração; nunca ligar em produção. O {@code resetToken} habilita o
     * endpoint de reinício usado pelos testes de navegador; sem ele o endpoint não existe.
     */
    public record Demo(@DefaultValue("false") boolean enabled, String staffPassword, String resetToken) {}
}
