package hu.unideb.szfm.csoneked.controller;

import hu.unideb.szfm.csoneked.dto.AdminMetricsDto;
import hu.unideb.szfm.csoneked.dto.ApiResponse;
import hu.unideb.szfm.csoneked.model.Booking;
import hu.unideb.szfm.csoneked.model.BookingStatus;
import hu.unideb.szfm.csoneked.model.Event;
import hu.unideb.szfm.csoneked.repository.BookingRepository;
import hu.unideb.szfm.csoneked.repository.EventRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public AdminController(EventRepository eventRepository,
                           BookingRepository bookingRepository) {
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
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
}
