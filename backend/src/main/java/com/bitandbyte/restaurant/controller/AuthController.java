package com.bitandbyte.restaurant.controller;

import com.bitandbyte.restaurant.dto.ApiResponse;
import com.bitandbyte.restaurant.dto.auth.AuthResponse;
import com.bitandbyte.restaurant.dto.auth.ForgotPasswordRequest;
import com.bitandbyte.restaurant.dto.auth.LoginRequest;
import com.bitandbyte.restaurant.dto.auth.RefreshRequest;
import com.bitandbyte.restaurant.dto.auth.RegisterRequest;
import com.bitandbyte.restaurant.dto.auth.ResetPasswordRequest;
import com.bitandbyte.restaurant.dto.auth.UserResponse;
import com.bitandbyte.restaurant.dto.auth.VerifyEmailRequest;
import com.bitandbyte.restaurant.security.CurrentUser;
import com.bitandbyte.restaurant.service.AuthService;
import com.bitandbyte.restaurant.service.EmailVerificationService;
import com.bitandbyte.restaurant.service.PasswordResetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Auth", description = "Register, log in, refresh tokens and log out")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final EmailVerificationService verification;
    private final PasswordResetService passwordReset;
    private final CurrentUser currentUser;

    public AuthController(AuthService authService, EmailVerificationService verification,
                          PasswordResetService passwordReset, CurrentUser currentUser) {
        this.authService = authService;
        this.verification = verification;
        this.passwordReset = passwordReset;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Create a customer account and log in")
    @SecurityRequirements
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(authService.register(request), "Account created"));
    }

    @Operation(summary = "Log in with username or email")
    @SecurityRequirements
    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(authService.login(request));
    }

    @Operation(summary = "Swap a refresh token for a new token pair. The old refresh token stops working.")
    @SecurityRequirements
    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok(authService.refresh(request.refreshToken()));
    }

    @Operation(summary = "Revoke a refresh token. Works even after the access token has expired.")
    @SecurityRequirements
    @PostMapping("/logout")
    public ApiResponse<Void> logout(@Valid @RequestBody RefreshRequest request) {
        authService.logout(request.refreshToken());
        return ApiResponse.message("Logged out");
    }

    @Operation(summary = "Email a password reset link. The answer is the same whether or not the account exists.")
    @SecurityRequirements
    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.requestPasswordReset(request.email());
        return ApiResponse.message("If an account uses this email, it will get a link to reset the password. "
                + "For kitchen staff, an admin approves it first.");
    }

    @Operation(summary = "Set a new password with the token from the reset email. Signs the user out everywhere.")
    @SecurityRequirements
    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordReset.reset(request.token(), request.newPassword());
        return ApiResponse.message("Password changed. Please log in with your new password.");
    }

    @Operation(summary = "Confirm an email address with the token from the verification email")
    @SecurityRequirements
    @PostMapping("/verify-email")
    public ApiResponse<Void> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        verification.verify(request.token());
        return ApiResponse.message("Your email address is verified.");
    }

    @Operation(summary = "Email the logged-in customer a new verification link")
    @PostMapping("/resend-verification")
    public ApiResponse<Void> resendVerification() {
        verification.resend(currentUser.id());
        return ApiResponse.message("We sent you a new link. Please check your inbox.");
    }

    @Operation(summary = "The logged-in user")
    @GetMapping("/me")
    public ApiResponse<UserResponse> me() {
        return ApiResponse.ok(authService.me(currentUser.id()));
    }
}
