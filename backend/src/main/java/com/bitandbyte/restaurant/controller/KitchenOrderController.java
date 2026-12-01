package com.bitandbyte.restaurant.controller;

import com.bitandbyte.restaurant.dto.ApiResponse;
import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.dto.order.OrderStatusRequest;
import com.bitandbyte.restaurant.service.KitchenService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Kitchen display system. Open to KITCHEN and ADMIN (see {@code SecurityConfig}).
 * Moving a ticket to OUT_FOR_DELIVERY removes it from the display.
 */
@Tag(name = "Kitchen Display System")
@RestController
@RequestMapping("/api/kitchen")
public class KitchenOrderController {

    private final KitchenService kitchen;

    public KitchenOrderController(KitchenService kitchen) {
        this.kitchen = kitchen;
    }

    @Operation(summary = "Active kitchen tickets (CONFIRMED and PREPARING), oldest first")
    @GetMapping("/orders")
    public ApiResponse<List<OrderResponse>> activeTickets() {
        return ApiResponse.ok(kitchen.activeTickets());
    }

    @Operation(summary = "Move a ticket: CONFIRMED -> PREPARING or PREPARING -> OUT_FOR_DELIVERY")
    @PatchMapping("/orders/{id}/status")
    public ApiResponse<OrderResponse> updateTicketStatus(@PathVariable Long id,
                                                         @Valid @RequestBody OrderStatusRequest request) {
        return ApiResponse.ok(kitchen.updateStatus(id, request.status(), request.reason()), "Ticket status updated");
    }
}
