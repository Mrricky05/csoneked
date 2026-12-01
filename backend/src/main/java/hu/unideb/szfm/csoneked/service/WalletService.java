package hu.unideb.szfm.csoneked.service;

import hu.unideb.szfm.csoneked.dto.TopupRequest;
import hu.unideb.szfm.csoneked.dto.TransactionDto;
import hu.unideb.szfm.csoneked.dto.UserDto;
import hu.unideb.szfm.csoneked.exception.ResourceNotFoundException;
import hu.unideb.szfm.csoneked.model.Transaction;
import hu.unideb.szfm.csoneked.model.TransactionType;
import hu.unideb.szfm.csoneked.model.User;
import hu.unideb.szfm.csoneked.repository.TransactionRepository;
import hu.unideb.szfm.csoneked.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Hancoin (Hc) egyenleg és pénztárca kezelése
 */
@Service
public class WalletService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public WalletService(UserRepository userRepository, TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    /**
     * Hancoin vásárlás / feltöltés jóváírása
     */
    @Transactional
    public UserDto topup(TopupRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("A felhasználó nem található! ID: " + request.getUserId()));

        long amount = request.getAmount();
        if (amount <= 0) {
            throw new IllegalArgumentException("A feltöltendő összeg pozitív kell legyen!");
        }

        user.setBalance(user.getBalance() + amount);
        user = userRepository.save(user);

        String desc = request.getDescription() != null && !request.getDescription().isBlank()
                ? request.getDescription()
                : "Hancoin egyenlegfeltöltés (+" + amount + " Hc)";

        Transaction tx = Transaction.builder()
                .user(user)
                .type(TransactionType.TOPUP)
                .amount(amount)
                .description(desc)
                .date(LocalDateTime.now())
                .build();
        transactionRepository.save(tx);

        return UserDto.fromEntity(user);
    }

    public List<TransactionDto> getUserTransactions(Long userId) {
        return transactionRepository.findByUserIdOrderByDateDesc(userId).stream()
                .map(TransactionDto::fromEntity)
                .collect(Collectors.toList());
    }

    public Long getUserBalance(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("A felhasználó nem található! ID: " + userId));
        return user.getBalance();
    }
}
