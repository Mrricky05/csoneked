package hu.unideb.szfm.csoneked.service;

import hu.unideb.szfm.csoneked.dto.BookingDto;
import hu.unideb.szfm.csoneked.dto.BookingRequest;
import hu.unideb.szfm.csoneked.exception.ResourceNotFoundException;
import hu.unideb.szfm.csoneked.model.*;
import hu.unideb.szfm.csoneked.repository.BookingRepository;
import hu.unideb.szfm.csoneked.repository.EventRepository;
import hu.unideb.szfm.csoneked.repository.TransactionRepository;
import hu.unideb.szfm.csoneked.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

/**
 * Jegyfoglalási üzleti logika (Hancoin levonás, kapacitásellenőrzés, lemondás visszatérítéssel)
 */
@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public BookingService(BookingRepository bookingRepository,
                          EventRepository eventRepository,
                          UserRepository userRepository,
                          TransactionRepository transactionRepository) {
        this.bookingRepository = bookingRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    /**
     * Új jegyfoglalás rögzítése:
     * 1. Férőhely kapacitás ellenőrzése
     * 2. Hancoin (Hc) fedezet vizsgálata
     * 3. Hancoin levonása a felhasználó egyenlegéből
     * 4. Férőhely levonása a rendezvényből
     * 5. Tranzakció és Foglalás entitás mentése
     */
    @Transactional
    public BookingDto createBooking(BookingRequest request) {
        Event event = eventRepository.findById(request.getEventId())
                .orElseThrow(() -> new ResourceNotFoundException("A rendezvény nem található! ID: " + request.getEventId()));

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("A felhasználó nem található! ID: " + request.getUserId()));

        int tickets = request.getTicketCount();
        if (tickets <= 0) {
            throw new IllegalArgumentException("A vásárolandó jegyek száma legalább 1 kell legyen!");
        }

        if (event.getAvailableSeats() < tickets) {
            throw new IllegalStateException("Sajnáljuk, nincs elegendő szabad férőhely erre a rendezvényre!");
        }

        long totalPrice = (long) tickets * event.getPrice();
        if (user.getBalance() < totalPrice) {
            throw new IllegalStateException("Nincs elegendő Hancoin (Hc) az egyenlegeden! Szükséges: " 
                    + totalPrice + " Hc, jelenlegi egyenleged: " + user.getBalance() + " Hc.");
        }

        // 1. Levonás az egyenlegből
        user.setBalance(user.getBalance() - totalPrice);
        userRepository.save(user);

        // 2. Férőhelyek frissítése
        event.setAvailableSeats(event.getAvailableSeats() - tickets);
        eventRepository.save(event);

        // 3. Jegyfoglalás mentése
        String bookingCode = generateBookingCode(event.getTitle());
        Booking booking = Booking.builder()
                .bookingCode(bookingCode)
                .event(event)
                .user(user)
                .userName(request.getUserName().trim())
                .userEmail(request.getUserEmail().trim())
                .ticketCount(tickets)
                .unitPrice(event.getPrice())
                .totalPrice((int) totalPrice)
                .bookingDate(LocalDateTime.now())
                .status(BookingStatus.CONFIRMED)
                .build();

        booking = bookingRepository.save(booking);

        // 4. Tranzakció naplózása
        Transaction transaction = Transaction.builder()
                .user(user)
                .type(TransactionType.PURCHASE)
                .amount(-totalPrice)
                .description("Jegyvásárlás: " + event.getTitle() + " (" + tickets + " db)")
                .date(LocalDateTime.now())
                .build();
        transactionRepository.save(transaction);

        return BookingDto.fromEntity(booking);
    }

    /**
     * Felhasználó saját foglalásainak lekérdezése
     */
    public List<BookingDto> getUserBookings(Long userId) {
        return bookingRepository.findByUserIdOrderByBookingDateDesc(userId).stream()
                .map(BookingDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Összes foglalás listázása (Admin felülethez)
     */
    public List<BookingDto> getAllBookings() {
        return bookingRepository.findAllByOrderByBookingDateDesc().stream()
                .map(BookingDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Jegyfoglalás lemondása:
     * 1. Férőhely visszatöltése a rendezvényhez
     * 2. Hancoin (Hc) visszatérítése a felhasználó egyenlegére
     * 3. REFUND tranzakció rögzítése
     */
    @Transactional
    public BookingDto cancelBooking(Long bookingId, Long userId, boolean isAdmin) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("A foglalás nem található! ID: " + bookingId));

        if (!isAdmin && !booking.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Csak a saját foglalásodat mondhatod le!");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Ez a jegyfoglalás már le lett mondva!");
        }

        // Állapot módosítása
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        // Férőhely visszatöltése
        Event event = booking.getEvent();
        if (event != null) {
            int restoredSeats = Math.min(event.getTotalCapacity(), event.getAvailableSeats() + booking.getTicketCount());
            event.setAvailableSeats(restoredSeats);
            eventRepository.save(event);
        }

        // Hancoin visszatérítése
        User user = booking.getUser();
        if (user != null) {
            long refundAmount = booking.getTotalPrice();
            user.setBalance(user.getBalance() + refundAmount);
            userRepository.save(user);

            // Visszatérítési tranzakció naplózása
            Transaction refundTx = Transaction.builder()
                    .user(user)
                    .type(TransactionType.REFUND)
                    .amount(refundAmount)
                    .description("Jegy lemondás visszatérítés: " + (event != null ? event.getTitle() : "Rendezvény"))
                    .date(LocalDateTime.now())
                    .build();
            transactionRepository.save(refundTx);
        }

        return BookingDto.fromEntity(booking);
    }

    private String generateBookingCode(String title) {
        String prefix = "CSO-2026-";
        String cleanTitle = title.replaceAll("[^a-zA-Z0-9]", "").toUpperCase();
        if (cleanTitle.length() > 6) {
            cleanTitle = cleanTitle.substring(0, 6);
        }
        int randomNum = 100 + new Random().nextInt(900);
        return prefix + cleanTitle + "-" + randomNum;
    }
}
