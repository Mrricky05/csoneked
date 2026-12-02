package hu.unideb.szfm.csoneked.dto;

import hu.unideb.szfm.csoneked.model.Booking;
import hu.unideb.szfm.csoneked.model.BookingStatus;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingDto {
    private Long id;
    private String bookingCode;
    private Long eventId;
    private String eventTitle;
    private LocalDate eventDate;
    private String eventTime;
    private String eventLocation;
    private Long userId;
    private String userName;
    private String userEmail;
    private Integer ticketCount;
    private Integer unitPrice;
    private Integer totalPrice;
    private LocalDateTime bookingDate;
    private BookingStatus status;

    public static BookingDto fromEntity(Booking b) {
        if (b == null) return null;
        return BookingDto.builder()
                .id(b.getId())
                .bookingCode(b.getBookingCode())
                .eventId(b.getEvent() != null ? b.getEvent().getId() : null)
                .eventTitle(b.getEvent() != null ? b.getEvent().getTitle() : "")
                .eventDate(b.getEvent() != null ? b.getEvent().getDate() : null)
                .eventTime(b.getEvent() != null ? b.getEvent().getTime() : "")
                .eventLocation(b.getEvent() != null ? b.getEvent().getLocation() : "")
                .userId(b.getUser() != null ? b.getUser().getId() : null)
                .userName(b.getUserName())
                .userEmail(b.getUserEmail())
                .ticketCount(b.getTicketCount())
                .unitPrice(b.getUnitPrice())
                .totalPrice(b.getTotalPrice())
                .bookingDate(b.getBookingDate())
                .status(b.getStatus())
                .build();
    }

    // Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public String getEventTitle() { return eventTitle; }
    public void setEventTitle(String eventTitle) { this.eventTitle = eventTitle; }

    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }

    public String getEventTime() { return eventTime; }
    public void setEventTime(String eventTime) { this.eventTime = eventTime; }

    public String getEventLocation() { return eventLocation; }
    public void setEventLocation(String eventLocation) { this.eventLocation = eventLocation; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }

    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }

    public Integer getTicketCount() { return ticketCount; }
    public void setTicketCount(Integer ticketCount) { this.ticketCount = ticketCount; }

    public Integer getUnitPrice() { return unitPrice; }
    public void setUnitPrice(Integer unitPrice) { this.unitPrice = unitPrice; }

    public Integer getTotalPrice() { return totalPrice; }
    public void setTotalPrice(Integer totalPrice) { this.totalPrice = totalPrice; }

    public LocalDateTime getBookingDate() { return bookingDate; }
    public void setBookingDate(LocalDateTime bookingDate) { this.bookingDate = bookingDate; }

    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
}
