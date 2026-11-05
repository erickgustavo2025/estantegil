package com.estantegil.api.demo;

import com.estantegil.api.config.ApiException;
import com.estantegil.api.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Reinicia os dados fictícios. Só existe com demo ligada e um token de reinício configurado. */
@RestController
@RequestMapping("/api/demo")
@ConditionalOnExpression(
        "'${estantegil.demo.enabled:false}' == 'true' and '${estantegil.demo.reset-token:}' != ''")
public class DemoResetController {
    private final DemoDataSeeder seeder;
    private final byte[] token;

    DemoResetController(DemoDataSeeder seeder, AppProperties properties) {
        this.seeder = seeder;
        this.token = properties.demo().resetToken().getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping("/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@RequestHeader(value = "X-Demo-Reset-Token", required = false) String given) {
        byte[] candidate = given == null ? new byte[0] : given.getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(token, candidate)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isto.");
        }
        seeder.reset();
    }
}
