package hu.unideb.szfm.csoneked.controller;

import hu.unideb.szfm.csoneked.dto.ApiResponse;
import hu.unideb.szfm.csoneked.dto.BookingDto;
import hu.unideb.szfm.csoneked.dto.BookingRequest;
import hu.unideb.szfm.csoneked.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BookingDto>> createBooking(@Valid @RequestBody BookingRequest request) {
        BookingDto booking = bookingService.createBooking(request);
        return ResponseEntity.ok(ApiResponse.ok("A jegyfoglalás sikeresen megtörtént! A Hancoin levonásra került.", booking));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<List<BookingDto>>> getUserBookings(@PathVariable Long userId) {
        List<BookingDto> bookings = bookingService.getUserBookings(userId);
        return ResponseEntity.ok(ApiResponse.ok(bookings));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<BookingDto>>> getAllBookings() {
        List<BookingDto> bookings = bookingService.getAllBookings();
        return ResponseEntity.ok(ApiResponse.ok(bookings));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<BookingDto>> cancelBooking(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false, defaultValue = "false") boolean isAdmin) {
        BookingDto cancelled = bookingService.cancelBooking(id, userId, isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("A foglalás sikeresen lemondva! A Hancoin visszatérült az egyenlegedre.", cancelled));
    }
}
