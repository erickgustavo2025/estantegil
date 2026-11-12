package com.estantegil.api.config;

import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Aceita o banco no formato que serviços como o Neon entregam na Vercel.
 *
 * <p>A integração do Neon cria {@code DATABASE_URL_UNPOOLED} e {@code DATABASE_URL} no formato
 * {@code postgresql://usuario:senha@host/banco?sslmode=require}. O driver JDBC não entende usuário e
 * senha dentro do endereço, então esta classe separa as partes em {@code spring.datasource.*}.
 *
 * <p>Só age quando {@code DB_URL} não foi definido e fora do perfil de testes: o {@code compose} e os
 * scripts locais continuam iguais. A conexão direta ({@code _UNPOOLED}) vem primeiro porque o Flyway usa travas de sessão,
 * que não funcionam através do pooler em modo de transação.
 */
public class DatabaseUrlEnvironment implements EnvironmentPostProcessor {

    static final String SOURCE_NAME = "estantegilDatabaseUrl";
    static final String POOL_SIZE = "spring.datasource.hikari.maximum-pool-size";
    /** Em hospedagem que sobe várias instâncias, poucas conexões por instância bastam. */
    static final int SERVERLESS_POOL_SIZE = 5;

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        // Os testes apontam para um banco descartável próprio e nunca devem trocar de banco por causa do
        // ambiente de quem os roda.
        if (hasText(environment.getProperty("DB_URL")) || environment.matchesProfiles("test")) {
            return;
        }
        String raw = firstWithText(
                environment.getProperty("DATABASE_URL_UNPOOLED"), environment.getProperty("DATABASE_URL"));
        if (raw == null) {
            return;
        }
        Map<String, Object> properties = new LinkedHashMap<>(toDatasourceProperties(raw));
        if (!environment.containsProperty(POOL_SIZE)) {
            properties.put(POOL_SIZE, SERVERLESS_POOL_SIZE);
        }
        environment.getPropertySources().addFirst(new MapPropertySource(SOURCE_NAME, properties));
    }

    /** Converte {@code postgresql://usuario:senha@host:porta/banco?sslmode=...} em propriedades do Spring. */
    static Map<String, String> toDatasourceProperties(String raw) {
        URI uri;
        try {
            uri = new URI(raw.trim());
        } catch (URISyntaxException e) {
            // A mensagem do erro original repetiria o endereço inteiro, com a senha.
            throw new IllegalStateException("DATABASE_URL não é um endereço válido do PostgreSQL.");
        }
        String scheme = uri.getScheme();
        if (!"postgresql".equals(scheme) && !"postgres".equals(scheme)) {
            throw new IllegalStateException("DATABASE_URL deve começar com postgresql://.");
        }
        String host = uri.getHost();
        if (!hasText(host)) {
            throw new IllegalStateException("DATABASE_URL não informa o servidor do banco.");
        }
        int port = uri.getPort() == -1 ? 5432 : uri.getPort();
        String path = uri.getRawPath();
        String database = path == null || path.length() <= 1 ? "postgres" : decode(path.substring(1));
        String sslMode = queryParameter(uri.getRawQuery(), "sslmode");

        Map<String, String> properties = new LinkedHashMap<>();
        properties.put(
                "spring.datasource.url",
                "jdbc:postgresql://" + host + ":" + port + "/" + database + "?sslmode="
                        + (hasText(sslMode) ? sslMode : "require"));

        String userInfo = uri.getRawUserInfo();
        if (hasText(userInfo)) {
            int colon = userInfo.indexOf(':');
            properties.put("spring.datasource.username", decode(colon < 0 ? userInfo : userInfo.substring(0, colon)));
            if (colon >= 0) {
                properties.put("spring.datasource.password", decode(userInfo.substring(colon + 1)));
            }
        }
        return properties;
    }

    private static String queryParameter(String rawQuery, String name) {
        if (rawQuery == null) {
            return null;
        }
        for (String pair : rawQuery.split("&")) {
            int equals = pair.indexOf('=');
            String key = equals < 0 ? pair : pair.substring(0, equals);
            if (key.equals(name)) {
                return equals < 0 ? "" : decode(pair.substring(equals + 1));
            }
        }
        return null;
    }

    /** Decodifica %XX sem transformar "+" em espaço, que é válido numa senha. */
    private static String decode(String value) {
        return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    private static String firstWithText(String first, String second) {
        if (hasText(first)) {
            return first;
        }
        return hasText(second) ? second : null;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
