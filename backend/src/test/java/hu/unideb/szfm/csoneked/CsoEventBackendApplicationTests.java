package hu.unideb.szfm.csoneked;

import hu.unideb.szfm.csoneked.dto.*;
import hu.unideb.szfm.csoneked.model.BookingStatus;
import hu.unideb.szfm.csoneked.service.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Automatikus egység- és integrációs tesztek a C.S.Ő EVENT rendszerhez
 * Tantárgy: Mérnöki Szoftverfejlesztés (Debreceni Egyetem)
 * Prezentáció követelmények: Felhasználókezelés, Rendezvénykezelés, Jegyfoglalás & Hancoin kreditrendszer
 */
@SpringBootTest
class CsoEventBackendApplicationTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private EventService eventService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private WalletService walletService;

    // =========================================================================
    // 1. Rendszerindulás és Kontextus ellenőrzés
    // =========================================================================

    @Test
    @DisplayName("Spring Boot kontextus sikeresen betöltődik és a service-ek elérhetők")
    void contextLoads() {
        assertNotNull(authService, "AuthService sikeresen injektálva!");
        assertNotNull(eventService, "EventService sikeresen injektálva!");
        assertNotNull(bookingService, "BookingService sikeresen injektálva!");
        assertNotNull(walletService, "WalletService sikeresen injektálva!");
    }

    // =========================================================================
    // 2. Felhasználókezelés & Autentikáció tesztek (AuthService)
    // =========================================================================

    @Test
    @DisplayName("Kezdeti Admin fiók sikeresen be tud jelentkezni")
    void testInitialAdminLogin() {
        LoginRequest req = LoginRequest.builder()
                .email("admin@csoneked.hu")
                .password("admin")
                .build();

        UserDto admin = authService.login(req);
        assertNotNull(admin);
        assertEquals("C.S.Ő Főadmin", admin.getName());
        assertEquals("ADMIN", admin.getRole().name());
        assertTrue(admin.getBalance() >= 0L);
    }

    @Test
    @DisplayName("Helytelen jelszóval a bejelentkezés elutasításra kerül")
    void testLoginWithWrongPasswordThrowsException() {
        LoginRequest req = LoginRequest.builder()
                .email("admin@csoneked.hu")
                .password("hibas_jelszo_123")
                .build();

        assertThrows(IllegalArgumentException.class, () -> authService.login(req),
                "Hibás jelszó esetén IllegalArgumentException-t kell dobni!");
    }

    @Test
    @DisplayName("Új felhasználó regisztrációja jelszóellenőrzéssel és 0 Hc kezdő egyenleggel")
    void testUserRegistrationWithZeroBalance() {
        long uniqueSuffix = System.currentTimeMillis();
        String testEmail = "teszt_" + uniqueSuffix + "@csoneked.hu";

        RegisterRequest req = RegisterRequest.builder()
                .name("Teszt Elek")
                .email(testEmail)
                .password("titkos123")
                .passwordConfirm("titkos123")
                .build();

        UserDto registered = authService.register(req);

        assertNotNull(registered.getId());
        assertEquals("Teszt Elek", registered.getName());
        assertEquals(testEmail, registered.getEmail());
        assertEquals(0L, registered.getBalance(), "Új felhasználónak 0 Hc kezdő egyenlege kell legyen!");

        // Bejelentkezés ellenőrzése az új adatokkal
        UserDto loggedIn = authService.login(LoginRequest.builder().email(testEmail).password("titkos123").build());
        assertEquals(registered.getId(), loggedIn.getId());
    }

    @Test
    @DisplayName("Eltérő jelszó megerősítés esetén a regisztráció meghiúsul")
    void testRegistrationPasswordMismatchThrowsException() {
        RegisterRequest req = RegisterRequest.builder()
                .name("Hibás Regisztráló")
                .email("hibas@csoneked.hu")
                .password("jelszoA123")
                .passwordConfirm("jelszoB999")
                .build();

        assertThrows(IllegalArgumentException.class, () -> authService.register(req),
                "Ha a két jelszó nem egyezik, a rendszernek hibát kell jeleznie!");
    }

    // =========================================================================
    // 3. Rendezvénykezelés tesztek (EventService)
    // =========================================================================

    @Test
    @DisplayName("Új rendezvény létrehozása, lekérdezése és keresése")
    void testEventCreationAndSearch() {
        EventDto newEvent = EventDto.builder()
                .title("Teszt Akusztik Koncert " + System.currentTimeMillis())
                .category("koncert")
                .date(LocalDate.now().plusDays(30))
                .time("19:30")
                .location("Debrecen, Nagyerdei Víztorony")
                .price(4500)
                .totalCapacity(150)
                .availableSeats(150)
                .organizer("Csőneked Rendezvényszervező")
                .description("Különleges akusztikus koncert teszteléshez.")
                .imageUrl("https://images.unsplash.com/photo-1470225620780-dba8ba36b745")
                .build();

        EventDto created = eventService.createEvent(newEvent);
        assertNotNull(created.getId());
        assertEquals(150, created.getAvailableSeats());

        // Lekérdezés azonosító alapján
        EventDto retrieved = eventService.getEventById(created.getId());
        assertEquals(created.getTitle(), retrieved.getTitle());

        // Keresés szűréssel
        List<EventDto> searchResults = eventService.getAllEvents("Akusztik", "koncert", "Debrecen", "date-asc");
        assertFalse(searchResults.isEmpty(), "A keresésnek meg kell találnia az újonnan felvett eseményt!");
    }

    // =========================================================================
    // 4. Jegyfoglalás & Hancoin levonás / visszatérítés (BookingService & Wallet)
    // =========================================================================

    @Test
    @DisplayName("Sikeres jegyfoglalás: Hancoin levonás és férőhely csökkenés")
    void testSuccessfulBookingDeductsHancoinAndSeats() {
        // 1. Felhasználó létrehozása (0 Hc) és egyenleg feltöltése 15 000 Hc-re
        long suffix = System.currentTimeMillis();
        UserDto buyer = authService.register(RegisterRequest.builder()
                .name("Vásárló Viki")
                .email("viki_" + suffix + "@csoneked.hu")
                .password("jelszo123")
                .passwordConfirm("jelszo123")
                .build());
        walletService.topup(TopupRequest.builder()
                .userId(buyer.getId())
                .amount(15000L)
                .description("Teszt feltöltés")
                .build());

        // 2. Rendezvény létrehozása
        EventDto event = eventService.createEvent(EventDto.builder()
                .title("Színházi Est " + suffix)
                .category("szinhaz")
                .date(LocalDate.now().plusDays(15))
                .time("18:00")
                .location("Csokonai Nemzeti Színház")
                .price(3000) // 3 000 Hc / jegy
                .totalCapacity(50)
                .availableSeats(50)
                .organizer("Színház Kft.")
                .description("Színházi előadás.")
                .build());

        // 3. 2 db jegy vásárlása (2 * 3 000 = 6 000 Hc)
        BookingRequest bookingReq = BookingRequest.builder()
                .eventId(event.getId())
                .userId(buyer.getId())
                .userName(buyer.getName())
                .userEmail(buyer.getEmail())
                .ticketCount(2)
                .build();

        BookingDto booking = bookingService.createBooking(bookingReq);

        assertNotNull(booking.getId());
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        assertEquals(6000, booking.getTotalPrice());
        assertTrue(booking.getBookingCode().startsWith("CSO-2026-"), "A jegykódnak 'CSO-2026-' formátumúnak kell lennie!");

        // 4. Ellenőrzés: Felhasználó egyenlege 15 000 - 6 000 = 9 000 Hc lett
        UserDto updatedBuyer = authService.getUserById(buyer.getId());
        assertEquals(9000L, updatedBuyer.getBalance());

        // 5. Ellenőrzés: Szabad férőhelyek száma 50 - 2 = 48 lett
        EventDto updatedEvent = eventService.getEventById(event.getId());
        assertEquals(48, updatedEvent.getAvailableSeats());
    }

    @Test
    @DisplayName("Fedezethiány esetén a rendszer megtagadja a jegyfoglalást")
    void testBookingFailsWhenInsufficientBalance() {
        long suffix = System.currentTimeMillis();
        UserDto poorUser = authService.register(RegisterRequest.builder()
                .name("Kis Pénzű Péter")
                .email("peter_" + suffix + "@csoneked.hu")
                .password("jelszo123")
                .passwordConfirm("jelszo123")
                .build()); // 0 Hc egyenlege van

        // Drága rendezvény (20 000 Hc / jegy)
        EventDto expensiveEvent = eventService.createEvent(EventDto.builder()
                .title("VIP Fesztivál Bérlet " + suffix)
                .category("fesztival")
                .date(LocalDate.now().plusDays(40))
                .time("12:00")
                .location("Tokaj")
                .price(20000)
                .totalCapacity(20)
                .availableSeats(20)
                .build());

        BookingRequest bookingReq = BookingRequest.builder()
                .eventId(expensiveEvent.getId())
                .userId(poorUser.getId())
                .userName(poorUser.getName())
                .userEmail(poorUser.getEmail())
                .ticketCount(1) // 20 000 Hc kellene, de csak 0 Hc van
                .build();

        assertThrows(IllegalStateException.class, () -> bookingService.createBooking(bookingReq),
                "Fedezethiány esetén a foglalást meg kell hiúsítani!");
    }

    @Test
    @DisplayName("Jegyfoglalás lemondása: a férőhely visszatöltődik és a Hancoin azonnal visszatérül")
    void testCancelBookingRefundsHancoinAndRestoresCapacity() {
        long suffix = System.currentTimeMillis();
        UserDto user = authService.register(RegisterRequest.builder()
                .name("Lemondó Lajos")
                .email("lajos_" + suffix + "@csoneked.hu")
                .password("jelszo123")
                .passwordConfirm("jelszo123")
                .build());
        walletService.topup(TopupRequest.builder()
                .userId(user.getId())
                .amount(15000L)
                .description("Teszt feltöltés")
                .build());

        EventDto event = eventService.createEvent(EventDto.builder()
                .title("Teszt Standup " + suffix)
                .category("szinhaz")
                .date(LocalDate.now().plusDays(20))
                .time("19:00")
                .location("Debrecen")
                .price(5000)
                .totalCapacity(100)
                .availableSeats(100)
                .build());

        // 1. Foglalás 1 db jegyre (5 000 Hc) -> egyenleg 10 000 Hc, szabad hely 99
        BookingDto booking = bookingService.createBooking(BookingRequest.builder()
                .eventId(event.getId())
                .userId(user.getId())
                .userName(user.getName())
                .userEmail(user.getEmail())
                .ticketCount(1)
                .build());

        assertEquals(10000L, authService.getUserById(user.getId()).getBalance());
        assertEquals(99, eventService.getEventById(event.getId()).getAvailableSeats());

        // 2. Jegy lemondása
        BookingDto cancelled = bookingService.cancelBooking(booking.getId(), user.getId(), false);
        assertEquals(BookingStatus.CANCELLED, cancelled.getStatus());

        // 3. Ellenőrzés: A Hancoin visszatérült (újra 15 000 Hc)
        UserDto refundedUser = authService.getUserById(user.getId());
        assertEquals(15000L, refundedUser.getBalance(), "A lemondott jegy ára hiánytalanul visszakerült az egyenlegre!");

        // 4. Ellenőrzés: A lefoglalt hely felszabadult (újra 100 szabad hely)
        EventDto restoredEvent = eventService.getEventById(event.getId());
        assertEquals(100, restoredEvent.getAvailableSeats(), "A férőhelynek azonnal vissza kell állnia!");
    }

    @Test
    @DisplayName("Hancoin egyenlegfeltöltés sikeresen növeli a tárcát")
    void testWalletTopupIncreasesBalance() {
        long suffix = System.currentTimeMillis();
        UserDto user = authService.register(RegisterRequest.builder()
                .name("Feltöltő Feri")
                .email("feri_" + suffix + "@csoneked.hu")
                .password("jelszo123")
                .passwordConfirm("jelszo123")
                .build()); // 0 Hc induló

        TopupRequest topupReq = TopupRequest.builder()
                .userId(user.getId())
                .amount(25000L)
                .description("Hancoin Csomag vásárlás (+25 000 Hc)")
                .build();

        UserDto toppedUpUser = walletService.topup(topupReq);
        assertEquals(25000L, toppedUpUser.getBalance(), "0 + 25 000 = 25 000 Hc kell legyen!");
    }
}
