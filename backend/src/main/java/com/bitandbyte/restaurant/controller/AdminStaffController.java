package com.bitandbyte.restaurant.controller;

import com.bitandbyte.restaurant.dto.ApiResponse;
import com.bitandbyte.restaurant.dto.admin.ApprovePasswordResetRequest;
import com.bitandbyte.restaurant.dto.admin.ChangeAdminEmailRequest;
import com.bitandbyte.restaurant.dto.admin.PasswordResetRequestResponse;
import com.bitandbyte.restaurant.dto.auth.UserResponse;
import com.bitandbyte.restaurant.service.StaffAccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Staff accounts. Admin only, enforced in {@code SecurityConfig}. */
@Tag(name = "Admin: staff", description = "Kitchen password requests and the admin's own email")
@RestController
@RequestMapping("/api/admin")
public class AdminStaffController {

    private final StaffAccountService staff;

    public AdminStaffController(StaffAccountService staff) {
        this.staff = staff;
    }

    @Operation(summary = "Kitchen staff who forgot their password, oldest first")
    @GetMapping("/password-requests")
    public ApiResponse<List<PasswordResetRequestResponse>> passwordRequests() {
        return ApiResponse.ok(staff.passwordRequests());
    }

    @Operation(summary = "Approve a request: emails the reset link to the given address")
    @PostMapping("/password-requests/{id}/approve")
    public ApiResponse<Void> approve(@PathVariable Long id, @Valid @RequestBody ApprovePasswordResetRequest request) {
        staff.approve(id, request);
        return ApiResponse.message("Reset link sent");
    }

    @Operation(summary = "Reject a request. No email is sent.")
    @DeleteMapping("/password-requests/{id}")
    public ApiResponse<Void> reject(@PathVariable Long id) {
        staff.reject(id);
        return ApiResponse.message("Request rejected");
    }

    @Operation(summary = "Change the logged-in admin's email. Needs the current password.")
    @PutMapping("/account/email")
    public ApiResponse<UserResponse> changeOwnEmail(@Valid @RequestBody ChangeAdminEmailRequest request) {
        return ApiResponse.ok(staff.changeOwnEmail(request));
    }
}
