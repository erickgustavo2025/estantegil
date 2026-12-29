package com.estantegil.api.demo;

import com.estantegil.api.auth.AccountEntity;
import com.estantegil.api.auth.AccountRepository;
import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.auth.Role;
import com.estantegil.api.catalog.BookEntity;
import com.estantegil.api.catalog.BookRepository;
import com.estantegil.api.catalog.Condition;
import com.estantegil.api.catalog.CopyEntity;
import com.estantegil.api.catalog.CopyRepository;
import com.estantegil.api.circulation.CirculationEntity;
import com.estantegil.api.circulation.CirculationRepository;
import com.estantegil.api.circulation.CirculationState;
import com.estantegil.api.config.AppProperties;
import com.estantegil.api.notices.NoticeEntity;
import com.estantegil.api.notices.NoticeRepository;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Dados fictícios da demonstração: acervo, dois alunos sem conta (para testar o primeiro acesso),
 * uma bibliotecária, uma conta de monitoria e duas circulações. Só roda com {@code estantegil.demo.enabled=true}.
 */
@Component
@ConditionalOnProperty(name = "estantegil.demo.enabled", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {
    public static final UUID MARINA = id("student-demo");
    public static final UUID LUIZA = id("other-student");
    public static final String STAFF_EMAIL = "equipe@estantegil.test";
    public static final String MONITOR_EMAIL = "monitoria@estantegil.test";

    private final BookRepository books;
    private final CopyRepository copies;
    private final PersonRepository people;
    private final AccountRepository accounts;
    private final CirculationRepository circulation;
    private final NoticeRepository notices;
    private final PasswordEncoder encoder;
    private final AppProperties properties;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    DemoDataSeeder(
            BookRepository books,
            CopyRepository copies,
            PersonRepository people,
            AccountRepository accounts,
            CirculationRepository circulation,
            NoticeRepository notices,
            PasswordEncoder encoder,
            AppProperties properties,
            JdbcTemplate jdbc,
            Clock clock) {
        this.books = books;
        this.copies = copies;
        this.people = people;
        this.accounts = accounts;
        this.circulation = circulation;
        this.notices = notices;
        this.encoder = encoder;
        this.properties = properties;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    public void run(String... args) {
        seed();
    }

    /** Apaga tudo e recria os dados. Usado pelos testes. */
    public void reset() {
        // Uma requisição ainda em andamento pode causar deadlock com o TRUNCATE; tentar de novo resolve.
        for (int attempt = 1; ; attempt++) {
            try {
                jdbc.execute(
                        "TRUNCATE password_reset_tokens, notices, circulation, sessions, login_throttle, accounts, persons, copies, books RESTART IDENTITY CASCADE");
                break;
            } catch (PessimisticLockingFailureException e) {
                if (attempt == 5) throw e;
                try {
                    Thread.sleep(200L * attempt);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
        seed();
    }

    @Transactional
    public void seed() {
        if (books.count() > 0 || people.count() > 0) return;
        String staffPassword = properties.demo().staffPassword();
        if (staffPassword == null || staffPassword.isBlank()) {
            throw new IllegalStateException("Defina estantegil.demo.staff-password para usar os dados de demonstração.");
        }
        Instant now = clock.instant();

        List<BookEntity> catalog = List.of(
                new BookEntity("dom-casmurro", "Dom Casmurro", "Machado de Assis", "Literatura brasileira",
                        "Uma memória, um amor e uma dúvida que atravessa gerações. Bentinho revisita a juventude e sua relação com Capitu neste clássico da literatura brasileira.",
                        1899, 256, "/covers/dom-casmurro.svg",
                        "Para conversar depois da última página. A história é conhecida; as suas perguntas, não."),
                new BookEntity("pequeno-principe", "O Pequeno Príncipe", "Antoine de Saint-Exupéry", "Ficção",
                        "Um encontro no deserto abre caminho para uma viagem sobre amizade, cuidado e as coisas que os adultos às vezes esquecem de enxergar.",
                        1943, 96, "/covers/pequeno-principe.svg", null),
                new BookEntity("cortico", "O Cortiço", "Aluísio Azevedo", "Literatura brasileira",
                        "As vidas de uma comunidade se cruzam em um cortiço carioca. Uma leitura sobre convivência, ambição e as forças sociais do Brasil do século XIX.",
                        1890, 304, "/covers/cortico.svg", null),
                new BookEntity("mensagem", "Mensagem", "Fernando Pessoa", "Poesia",
                        "Poemas que atravessam símbolos, viagens e o imaginário português. Um livro curto para ler devagar e reencontrar em diferentes momentos.",
                        1934, 112, "/covers/mensagem.svg", null),
                new BookEntity("alice", "Alice no País das Maravilhas", "Lewis Carroll", "Ficção",
                        "Uma queda inesperada leva Alice a um lugar onde a lógica muda de forma. Imaginação e curiosidade acompanham cada encontro desta aventura.",
                        1865, 176, "/covers/alice.svg", null),
                new BookEntity("logica", "Primeiros passos em programação", "Acervo didático demonstrativo", "Tecnologia",
                        "Material fictício da demonstração: uma introdução a algoritmos, variáveis e estruturas de decisão. Representa os materiais técnicos que poderão integrar o acervo.",
                        2026, 180, "/covers/logica.svg", null));
        books.saveAllAndFlush(catalog);
        for (BookEntity book : catalog) {
            copies.save(new CopyEntity(book.getId() + "-01", book.getId(), Condition.GOOD));
            copies.save(new CopyEntity(
                    book.getId() + "-02",
                    book.getId(),
                    book.getId().equals("mensagem") ? Condition.DAMAGED : Condition.GOOD));
        }

        people.save(PersonEntity.student(
                MARINA, "Marina Oliveira", "2º ano · DS", "MO", "20260001", LocalDate.of(2009, 3, 14)));
        people.save(PersonEntity.student(
                LUIZA, "Luiza Santos", "1º ano · DS", "LS", "20260002", LocalDate.of(2009, 8, 2)));
        UUID staff = id("staff-demo");
        people.saveAndFlush(PersonEntity.staff(staff, Role.LIBRARIAN, "Equipe da biblioteca", "Bibliotecária", "EB"));
        accounts.save(new AccountEntity(
                UUID.randomUUID(), staff, STAFF_EMAIL, encoder.encode(staffPassword), now));
        UUID monitor = id("monitor-demo");
        people.saveAndFlush(PersonEntity.staff(monitor, Role.MONITOR, "Monitoria da biblioteca", "Monitoria", "MB"));
        accounts.save(new AccountEntity(
                UUID.randomUUID(), monitor, MONITOR_EMAIL, encoder.encode(staffPassword), now));

        circulation.save(new CirculationEntity(
                UUID.randomUUID(), "EG-LUIZA1", LUIZA, "mensagem-01", "mensagem",
                CirculationState.RESERVED, now, now.plus(Duration.ofHours(24)), null));
        circulation.save(new CirculationEntity(
                UUID.randomUUID(), "EG-MARINA", MARINA, "pequeno-principe-01", "pequeno-principe",
                CirculationState.BORROWED, now.minus(Duration.ofHours(48)), now.minus(Duration.ofHours(24)),
                now.plus(Duration.ofHours(120))));

        notices.save(new NoticeEntity(UUID.randomUUID(), NoticeEntity.Kind.CARE,
                "A próxima leitura também depende de você.",
                "Use um marcador, cuide das páginas e devolva seu livro à equipe. Percebeu algum dano? Avise no atendimento.",
                monitor, now.minus(Duration.ofHours(2))));
        notices.save(new NoticeEntity(UUID.randomUUID(), NoticeEntity.Kind.RECOMMENDATION,
                "Qual livro você indicaria para um amigo?",
                "Explore as escolhas da monitoria no catálogo. Uma conversa sobre leitura pode começar com uma indicação sua.",
                monitor, now.minus(Duration.ofHours(1))));
    }

    private static UUID id(String name) {
        return UUID.nameUUIDFromBytes(name.getBytes(StandardCharsets.UTF_8));
    }
}
