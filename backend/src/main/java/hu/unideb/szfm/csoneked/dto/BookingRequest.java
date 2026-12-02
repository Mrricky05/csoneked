package hu.unideb.szfm.csoneked.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingRequest {

    @NotNull(message = "A rendezvény azonosítója kötelező!")
    private Long eventId;

    @NotNull(message = "A felhasználó azonosítója kötelező!")
    private Long userId;

    @NotBlank(message = "A megrendelő neve kötelező!")
    private String userName;

    @NotBlank(message = "A megrendelő e-mail címe kötelező!")
    @Email(message = "Érvénytelen e-mail cím!")
    private String userEmail;

    @NotNull(message = "A jegyek száma kötelező!")
    @Min(value = 1, message = "Legalább 1 jegyet kell vásárolni!")
    private Integer ticketCount;

    // Getters & Setters
    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }

    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }

    public Integer getTicketCount() { return ticketCount; }
    public void setTicketCount(Integer ticketCount) { this.ticketCount = ticketCount; }
}
