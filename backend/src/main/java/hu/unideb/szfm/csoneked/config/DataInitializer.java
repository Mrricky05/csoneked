package hu.unideb.szfm.csoneked.config;

import hu.unideb.szfm.csoneked.model.Role;
import hu.unideb.szfm.csoneked.model.User;
import hu.unideb.szfm.csoneked.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Rendszeradminisztrátor fiók létrehozása az SQLite adatbázisban (cso_event.db), ha az még üres.
 * Demó rendezvények és mintaadatok nem kerülnek automatikusan feltöltésre.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;

    @Value("${cso.data.init:true}")
    private boolean initEnabled;

    public DataInitializer(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (!initEnabled) {
            log.info("Adatbázis inicializálás letiltva a konfigurációban.");
            return;
        }

        if (userRepository.count() == 0) {
            seedAdminUser();
            log.info("Alapértelmezett adminisztrátor fiók létrehozva az SQLite adatbázisban (cso_event.db).");
        } else {
            log.info("SQLite adatbázis már tartalmaz felhasználókat ({}), inicializálás kihagyva.", userRepository.count());
        }
    }

    public void seedAdminUser() {
        User admin = User.builder()
                .name("C.S.Ő Főadmin")
                .email("admin@csoneked.hu")
                .password("admin")
                .role(Role.ADMIN)
                .balance(0L)
                .createdAt(LocalDateTime.now())
                .build();
        userRepository.save(admin);
    }
}
