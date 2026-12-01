package hu.unideb.szfm.csoneked.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TopupRequest {

    @NotNull(message = "A felhasználó azonosítója kötelező!")
    private Long userId;

    @NotNull(message = "A feltöltendő Hancoin összeg kötelező!")
    @Min(value = 500, message = "A minimális feltöltés 500 Hc!")
    private Long amount;

    private String description;

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public Long getAmount() { return amount; }
    public void setAmount(Long amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
