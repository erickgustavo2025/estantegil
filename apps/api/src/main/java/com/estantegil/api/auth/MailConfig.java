package com.estantegil.api.auth;

import com.estantegil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

@Configuration
class MailConfig {
    private static final Logger log = LoggerFactory.getLogger(MailConfig.class);

    /** Com SMTP configurado (SPRING_MAIL_HOST), envia o link por e-mail em texto simples. */
    @Bean
    @ConditionalOnExpression("'${spring.mail.host:}' != ''")
    PasswordResetMailer smtpMailer(ObjectProvider<JavaMailSender> sender, AppProperties properties) {
        return (email, firstName, link, minutes) -> {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(properties.mail().from());
            message.setTo(email);
            message.setSubject("EstanteGil: criar uma nova senha");
            message.setText("""
                    Olá, %s!

                    Recebemos um pedido para criar uma nova senha no EstanteGil.
                    Use o link abaixo em até %d minutos:

                    %s

                    Se não foi você, ignore este e-mail: sua senha continua a mesma.
                    """.formatted(firstName, minutes, link));
            sender.getObject().send(message);
        };
    }

    /** Sem SMTP, nada é enviado e o link não aparece em lugar nenhum. */
    @Bean
    @ConditionalOnMissingBean(PasswordResetMailer.class)
    PasswordResetMailer disabledMailer() {
        return (email, firstName, link, minutes) ->
                log.warn("Envio de e-mail não configurado: o link de recuperação não foi enviado.");
    }
}
