package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.PageResponse;
import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.dto.order.OrderSummaryResponse;
import com.bitandbyte.restaurant.dto.order.PlaceOrderRequest;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.Address;
import com.bitandbyte.restaurant.model.CartItem;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.MenuItem;
import com.bitandbyte.restaurant.model.OrderItem;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.Payment;
import com.bitandbyte.restaurant.model.PaymentMethod;
import com.bitandbyte.restaurant.model.PaymentStatus;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.AddressRepository;
import com.bitandbyte.restaurant.repository.CartItemRepository;
import com.bitandbyte.restaurant.repository.CustomerOrderRepository;
import com.bitandbyte.restaurant.repository.PaymentRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.security.CurrentUser;
import com.bitandbyte.restaurant.service.OrderStatusPolicy.Actor;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Handles customer cart checkout, order history, and cancellations.
// All queries filter by current user id so customers only see their own orders.
@Service
public class OrderService {

    private final CustomerOrderRepository orders;
    private final CartItemRepository cartItems;
    private final AddressRepository addresses;
    private final UserRepository users;
    private final PaymentRepository payments;
    private final PricingCalculator pricing;
    private final OrderNumberGenerator orderNumbers;
    private final OrderLifecycle lifecycle;
    private final EmailVerificationService verification;
    private final CurrentUser currentUser;
    private final Clock clock;

    public OrderService(CustomerOrderRepository orders, CartItemRepository cartItems, AddressRepository addresses,
                        UserRepository users, PaymentRepository payments, PricingCalculator pricing,
                        OrderNumberGenerator orderNumbers, OrderLifecycle lifecycle,
                        EmailVerificationService verification, CurrentUser currentUser, Clock clock) {
        this.orders = orders;
        this.cartItems = cartItems;
        this.addresses = addresses;
        this.users = users;
        this.payments = payments;
        this.pricing = pricing;
        this.orderNumbers = orderNumbers;
        this.lifecycle = lifecycle;
        this.verification = verification;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    // Place an order from current cart: validate stock, calculate totals,
    // take snapshot of delivery address, decrease stock, and empty cart.
    // Uses @Version on MenuItem so concurrent buyers of the last item won't oversell.
    @Transactional
    public OrderResponse place(PlaceOrderRequest request) {
        Long userId = currentUser.id();
        List<CartItem> lines = cartItems.findByUserIdOrderByAddedAtAsc(userId);
        if (lines.isEmpty()) {
            throw ApiException.badRequest("CART_EMPTY", "Your cart is empty");
        }
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User", userId));
        verification.requireVerified(user);
        Address address = resolveAddress(userId, request.addressId());

        CustomerOrder order = new CustomerOrder();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem line : lines) {
            MenuItem item = line.getMenuItem();
            StockCheck.require(item, line.getQuantity());
            item.setStockQuantity(item.getStockQuantity() - line.getQuantity());
            OrderItem orderItem = OrderItem.of(item, line.getQuantity());
            order.addItem(orderItem);
            subtotal = subtotal.add(orderItem.getLineTotal());
        }

        PricingCalculator.Totals totals = pricing.calculate(subtotal);
        order.setUser(user);
        order.setOrderNumber(orderNumbers.next());
        order.setPaymentMethod(request.paymentMethod());
        // COD orders start CONFIRMED. Razorpay orders start PENDING until paid.
        order.setStatus(request.paymentMethod() == PaymentMethod.COD ? OrderStatus.CONFIRMED : OrderStatus.PENDING);
        order.setSubtotal(totals.subtotal());
        order.setTaxAmount(totals.taxAmount());
        order.setDeliveryCharge(totals.deliveryCharge());
        order.setGrandTotal(totals.grandTotal());
        order.snapshotAddress(address, user.getFullName(), user.getPhone());
        order.setOrderedAt(clock.instant());
        orders.save(order);

        if (request.paymentMethod() == PaymentMethod.COD) {
            Payment payment = new Payment();
            payment.setOrder(order);
            payment.setMethod(PaymentMethod.COD);
            payment.setStatus(PaymentStatus.PENDING);
            payment.setAmount(totals.grandTotal());
            payments.save(payment);
        }

        cartItems.deleteAll(lines);
        // Flush now so any optimistic lock / stock conflict fails here and rolls back
        orders.flush();
        // COD orders are CONFIRMED from the start, so they never pass through a transition
        lifecycle.announce(order);
        return lifecycle.toResponse(order, Actor.CUSTOMER);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryResponse> list(List<OrderStatus> statuses, Pageable pageable) {
        Long userId = currentUser.id();
        Specification<CustomerOrder> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));
            if (statuses != null && !statuses.isEmpty()) {
                predicates.add(root.get("status").in(statuses));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return PageResponse.from(orders.findAll(spec, pageable), OrderSummaryResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse get(Long id) {
        return lifecycle.toResponse(findOwn(id), Actor.CUSTOMER);
    }

    // Customers can cancel while PENDING or CONFIRMED. Stock gets restored to menu.
    @Transactional
    public OrderResponse cancel(Long id, String reason) {
        CustomerOrder order = findOwn(id);
        lifecycle.transition(order, OrderStatus.CANCELLED, Actor.CUSTOMER, reason);
        orders.flush();
        return lifecycle.toResponse(order, Actor.CUSTOMER);
    }

    private CustomerOrder findOwn(Long id) {
        return orders.findByIdAndUserId(id, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Order", id));
    }

    private Address resolveAddress(Long userId, Long addressId) {
        if (addressId != null) {
            return addresses.findByIdAndUserId(addressId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Address", addressId));
        }
        return addresses.findFirstByUserIdAndDefaultAddressTrue(userId)
                .orElseThrow(() -> ApiException.badRequest("ADDRESS_REQUIRED",
                        "Add a delivery address before placing an order"));
    }
}
