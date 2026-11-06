package com.estantegil.api;

import com.estantegil.api.demo.DemoDataSeeder;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

@SpringBootTest(properties = "spring.main.allow-bean-definition-overriding=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestClockConfig.class)
abstract class ApiTestSupport {
    static final String MARINA = "{\"registration\":\"20260001\",\"birthDate\":\"2009-03-14\"}";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired DemoDataSeeder seeder;
    @Autowired MutableClock clock;
    @Autowired JdbcTemplate jdbc;
    @Autowired CapturingMailer mailer;

    @BeforeEach
    void resetDatabase() {
        clock.reset();
        mailer.sent.clear();
        mailer.configured = true;
        seeder.reset();
    }

    ResultActions post(String path, Object body, String token) throws Exception {
        var request = MockMvcRequestBuilders.post(path).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        if (token != null) request.header("Authorization", "Bearer " + token);
        return mvc.perform(request);
    }

    ResultActions get(String path, String token) throws Exception {
        var request = MockMvcRequestBuilders.get(path);
        if (token != null) request.header("Authorization", "Bearer " + token);
        return mvc.perform(request);
    }

    String tokenOf(ResultActions result) throws Exception {
        JsonNode node = json.readTree(result.andReturn().getResponse().getContentAsString());
        return node.get("token").asText();
    }

    String register(String registration, String birthDate, String email, String password) throws Exception {
        return tokenOf(post("/api/auth/register", Map.of(
                "registration", registration, "birthDate", birthDate, "email", email, "password", password), null));
    }

    String marina() throws Exception {
        return register("20260001", "2009-03-14", "marina@exemplo.com", "senha-segura-1");
    }

    String luiza() throws Exception {
        return register("20260002", "2009-08-02", "luiza@exemplo.com", "senha-segura-2");
    }

    String staff() throws Exception {
        return tokenOf(post("/api/auth/login", Map.of(
                "email", DemoDataSeeder.STAFF_EMAIL, "password", "biblioteca-demo-26"), null));
    }

    String monitor() throws Exception {
        return tokenOf(post("/api/auth/login", Map.of(
                "email", DemoDataSeeder.MONITOR_EMAIL, "password", "biblioteca-demo-26"), null));
    }

    JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
