package hu.unideb.szfm.csoneked.dto;

import hu.unideb.szfm.csoneked.model.Transaction;
import hu.unideb.szfm.csoneked.model.TransactionType;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransactionDto {
    private Long id;
    private Long userId;
    private TransactionType type;
    private Long amount;
    private String description;
    private LocalDateTime date;

    public static TransactionDto fromEntity(Transaction t) {
        if (t == null) return null;
        return TransactionDto.builder()
                .id(t.getId())
                .userId(t.getUser() != null ? t.getUser().getId() : null)
                .type(t.getType())
                .amount(t.getAmount())
                .description(t.getDescription())
                .date(t.getDate())
                .build();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public TransactionType getType() { return type; }
    public void setType(TransactionType type) { this.type = type; }

    public Long getAmount() { return amount; }
    public void setAmount(Long amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDateTime getDate() { return date; }
    public void setDate(LocalDateTime date) { this.date = date; }
}
