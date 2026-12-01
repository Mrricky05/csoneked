package hu.unideb.szfm.csoneked.controller;

import hu.unideb.szfm.csoneked.dto.ApiResponse;
import hu.unideb.szfm.csoneked.dto.TopupRequest;
import hu.unideb.szfm.csoneked.dto.TransactionDto;
import hu.unideb.szfm.csoneked.dto.UserDto;
import hu.unideb.szfm.csoneked.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @PostMapping("/topup")
    public ResponseEntity<ApiResponse<UserDto>> topup(@Valid @RequestBody TopupRequest request) {
        UserDto updatedUser = walletService.topup(request);
        return ResponseEntity.ok(ApiResponse.ok("Hancoin (Hc) egyenleg sikeresen feltöltve!", updatedUser));
    }

    @GetMapping("/transactions/{userId}")
    public ResponseEntity<ApiResponse<List<TransactionDto>>> getTransactions(@PathVariable Long userId) {
        List<TransactionDto> transactions = walletService.getUserTransactions(userId);
        return ResponseEntity.ok(ApiResponse.ok(transactions));
    }

    @GetMapping("/balance/{userId}")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getBalance(@PathVariable Long userId) {
        Long balance = walletService.getUserBalance(userId);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("balance", balance)));
    }
}
