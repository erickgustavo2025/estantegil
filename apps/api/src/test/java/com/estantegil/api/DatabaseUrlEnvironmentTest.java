package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.estantegil.api.config.DatabaseUrlEnvironment;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.mock.env.MockEnvironment;

class DatabaseUrlEnvironmentTest {

    @Test
    void readsTheConnectionStringThatNeonGivesToVercel() {
        var env = new MockEnvironment()
                .withProperty(
                        "DATABASE_URL_UNPOOLED",
                        "postgresql://neondb_owner:s3nh%40+forte@ep-cool-name-123456.us-east-1.aws.neon.tech/neondb"
                                + "?sslmode=require&channel_binding=require")
                .withProperty("DATABASE_URL", "postgresql://outro:x@pooler.example.com/outro");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("spring.datasource.url"))
                .isEqualTo("jdbc:postgresql://ep-cool-name-123456.us-east-1.aws.neon.tech:5432/neondb?sslmode=require");
        assertThat(env.getProperty("spring.datasource.username")).isEqualTo("neondb_owner");
        assertThat(env.getProperty("spring.datasource.password")).isEqualTo("s3nh@+forte");
        assertThat(env.getProperty("spring.datasource.hikari.maximum-pool-size")).isEqualTo("5");
    }

    @Test
    void usesThePooledAddressWhenItIsTheOnlyOneAndRequiresTlsByDefault() {
        var env = new MockEnvironment().withProperty("DATABASE_URL", "postgres://ana:pw@db.example.com:6543/biblioteca");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("spring.datasource.url"))
                .isEqualTo("jdbc:postgresql://db.example.com:6543/biblioteca?sslmode=require");
        assertThat(env.getProperty("spring.datasource.username")).isEqualTo("ana");
    }

    @Test
    void leavesTheExplicitConfigurationAloneWhenDbUrlIsSet() {
        var env = new MockEnvironment()
                .withProperty("DB_URL", "jdbc:postgresql://db:5432/estantegil")
                .withProperty("DATABASE_URL", "postgresql://ana:pw@db.example.com/biblioteca");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getPropertySources().contains("estantegilDatabaseUrl")).isFalse();
    }

    @Test
    void doesNothingWithoutAnyDatabaseAddress() {
        var env = new MockEnvironment();

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getPropertySources().contains("estantegilDatabaseUrl")).isFalse();
    }

    @Test
    void keepsAPoolSizeChosenByHand() {
        var env = new MockEnvironment()
                .withProperty("DATABASE_URL", "postgresql://ana:pw@db.example.com/biblioteca")
                .withProperty("spring.datasource.hikari.maximum-pool-size", "12");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("spring.datasource.hikari.maximum-pool-size")).isEqualTo("12");
    }

    @Test
    void rejectsOtherDatabasesWithoutEchoingThePassword() {
        assertThatThrownBy(() -> new DatabaseUrlEnvironment()
                        .postProcessEnvironment(
                                new MockEnvironment().withProperty("DATABASE_URL", "mysql://ana:segredo@db/x"),
                                new SpringApplication()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining("segredo");
    }

    @Test
    void defaultsToThePostgresDatabaseWhenThePathIsEmpty() {
        var env = new MockEnvironment().withProperty("DATABASE_URL", "postgresql://ana:pw@db.example.com");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("spring.datasource.url"))
                .isEqualTo("jdbc:postgresql://db.example.com:5432/postgres?sslmode=require");
    }

    @Test
    void neverRedirectsTheTestsToAnotherDatabase() {
        var env = new MockEnvironment().withProperty("DATABASE_URL", "postgresql://ana:pw@db.example.com/biblioteca");
        env.setActiveProfiles("test");

        new DatabaseUrlEnvironment().postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getPropertySources().contains("estantegilDatabaseUrl")).isFalse();
    }
}
