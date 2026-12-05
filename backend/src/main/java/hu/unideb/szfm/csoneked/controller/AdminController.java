package hu.unideb.szfm.csoneked.controller;

import hu.unideb.szfm.csoneked.config.DataInitializer;
import hu.unideb.szfm.csoneked.dto.AdminMetricsDto;
import hu.unideb.szfm.csoneked.dto.ApiResponse;
import hu.unideb.szfm.csoneked.model.Booking;
import hu.unideb.szfm.csoneked.model.BookingStatus;
import hu.unideb.szfm.csoneked.model.Event;
import hu.unideb.szfm.csoneked.repository.BookingRepository;
import hu.unideb.szfm.csoneked.repository.EventRepository;
import hu.unideb.szfm.csoneked.repository.TransactionRepository;
import hu.unideb.szfm.csoneked.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final DataInitializer dataInitializer;

    public AdminController(EventRepository eventRepository,
                           BookingRepository bookingRepository,
                           UserRepository userRepository,
                           TransactionRepository transactionRepository,
                           DataInitializer dataInitializer) {
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.dataInitializer = dataInitializer;
    }

    /**
     * Admin vezérlőpult 4 fő mérőszáma
     */
    @GetMapping("/metrics")
    public ResponseEntity<ApiResponse<AdminMetricsDto>> getMetrics() {
        List<Event> events = eventRepository.findAll();
        List<Booking> bookings = bookingRepository.findAll();

        long totalEvents = events.size();
        long activeBookings = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
                .count();

        long totalRevenue = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
                .mapToLong(b -> b.getTotalPrice() != null ? b.getTotalPrice() : 0L)
                .sum();

        int totalCap = events.stream().mapToInt(Event::getTotalCapacity).sum();
        int bookedSeats = events.stream().mapToInt(e -> e.getTotalCapacity() - e.getAvailableSeats()).sum();
        int occupancyPercent = totalCap > 0 ? (int) Math.round(((double) bookedSeats / totalCap) * 100) : 0;

        AdminMetricsDto metrics = AdminMetricsDto.builder()
                .totalEvents(totalEvents)
                .activeBookings(activeBookings)
                .totalRevenueHancoin(totalRevenue)
                .occupancyRatePercent(occupancyPercent)
                .build();

        return ResponseEntity.ok(ApiResponse.ok(metrics));
    }

    /**
     * SQLite mintaadatok alaphelyzetbe állítása a kurzus bemutatójához
     */
    @PostMapping("/reset-data")
    public ResponseEntity<ApiResponse<String>> resetData() {
        bookingRepository.deleteAll();
        transactionRepository.deleteAll();
        eventRepository.deleteAll();
        userRepository.deleteAll();

        dataInitializer.seedData();

        return ResponseEntity.ok(ApiResponse.ok("Az SQLite adatbázis adatai sikeresen visszaálltak a kezdeti mintaadatokra!", "RESET_OK"));
    }
}
