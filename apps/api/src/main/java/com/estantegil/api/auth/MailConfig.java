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

    /** Com SMTP configurado (SPRING_MAIL_HOST), envia os links por e-mail em texto simples. */
    @Bean
    @ConditionalOnExpression("'${spring.mail.host:}' != ''")
    PasswordResetMailer smtpMailer(ObjectProvider<JavaMailSender> sender, AppProperties properties) {
        return new PasswordResetMailer() {
            @Override
            public void send(String email, String firstName, String link, int minutes) {
                deliver(email, "EstanteGil: criar uma nova senha", """
                        Olá, %s!

                        Recebemos um pedido para criar uma nova senha no EstanteGil.
                        Use o link abaixo em até %d minutos:

                        %s

                        Se não foi você, ignore este e-mail: sua senha continua a mesma.
                        """.formatted(firstName, minutes, link));
            }

            @Override
            public void sendInvite(String email, String firstName, String link, int hours) {
                deliver(email, "EstanteGil: seu acesso à equipe da biblioteca", """
                        Olá, %s!

                        A biblioteca criou seu acesso ao EstanteGil. Para escolher sua senha,
                        use o link abaixo em até %d horas:

                        %s

                        Depois, entre com este e-mail e a senha escolhida.
                        """.formatted(firstName, hours, link));
            }

            @Override
            public boolean sendsEmail() {
                return true;
            }

            private void deliver(String to, String subject, String text) {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(properties.mail().from());
                message.setTo(to);
                message.setSubject(subject);
                message.setText(text);
                sender.getObject().send(message);
            }
        };
    }

    /** Sem SMTP, nada é enviado e os links não aparecem em log. */
    @Bean
    @ConditionalOnMissingBean(PasswordResetMailer.class)
    PasswordResetMailer disabledMailer() {
        return new PasswordResetMailer() {
            @Override
            public void send(String email, String firstName, String link, int minutes) {
                log.warn("Envio de e-mail não configurado: o link de recuperação não foi enviado.");
            }

            @Override
            public void sendInvite(String email, String firstName, String link, int hours) {
                log.info("Envio de e-mail não configurado: o convite deve ser entregue pela bibliotecária.");
            }

            @Override
            public boolean sendsEmail() {
                return false;
            }
        };
    }
}
