package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ConcurrencyApiTest extends ApiTestSupport {
    @Autowired PersonRepository people;

    private List<Integer> runTogether(List<Callable<Integer>> jobs) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(jobs.size());
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        for (Callable<Integer> job : jobs) {
            futures.add(pool.submit(() -> {
                start.await();
                return job.call();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> f : futures) statuses.add(f.get());
        pool.shutdown();
        return statuses;
    }

    @Test
    void sixStudentsRaceForTwoCopiesAndExactlyTwoWin() throws Exception {
        List<Callable<Integer>> jobs = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            String registration = "2026010" + i;
            people.save(PersonEntity.student(UUID.randomUUID(), "Aluno " + i, "1º ano", "A" + i,
                    registration, LocalDate.of(2010, 1, 1 + i)));
            String token = register(registration, "2010-01-0" + (1 + i), "aluno" + i + "@exemplo.com", "senha-segura-" + i);
            jobs.add(() -> post("/api/reservations", Map.of("bookId", "dom-casmurro"), token)
                    .andReturn().getResponse().getStatus());
        }
        List<Integer> statuses = runTogether(jobs);
        assertThat(statuses.stream().filter(s -> s == 201).count()).isEqualTo(2);
        assertThat(statuses.stream().filter(s -> s == 409).count()).isEqualTo(4);
        assertThat(jdbc.queryForObject(
                        "select count(*) from circulation where book_id = 'dom-casmurro' and state = 'RESERVED'",
                        Integer.class))
                .isEqualTo(2);
    }

    @Test
    void oneStudentCannotBeatTheLimitWithParallelRequests() throws Exception {
        String token = marina(); // já tem 1 empréstimo; limite de 2
        List<Callable<Integer>> jobs = new ArrayList<>();
        for (String book : List.of("dom-casmurro", "cortico", "alice", "logica")) {
            jobs.add(() -> post("/api/reservations", Map.of("bookId", book), token)
                    .andReturn().getResponse().getStatus());
        }
        List<Integer> statuses = runTogether(jobs);
        assertThat(statuses.stream().filter(s -> s == 201).count()).isEqualTo(1);
        assertThat(jdbc.queryForObject(
                        "select count(*) from circulation where student_id = ? and state in ('RESERVED','BORROWED')",
                        Integer.class, com.estantegil.api.demo.DemoDataSeeder.MARINA))
                .isEqualTo(2);
    }
}
