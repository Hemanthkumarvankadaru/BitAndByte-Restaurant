package com.bitandbyte.restaurant.repository;

import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.PaymentMethod;
import com.bitandbyte.restaurant.model.PaymentStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {

    Optional<CustomerOrder> findByOrderNumber(String orderNumber);

    List<CustomerOrder> findByStatusInOrderByOrderedAtAsc(List<OrderStatus> statuses);

    boolean existsByOrderNumber(String orderNumber);

    // Safe lookup: returns empty if the order belongs to another customer
    Optional<CustomerOrder> findByIdAndUserId(Long id, Long userId);

    long countByOrderedAtGreaterThanEqualAndOrderedAtLessThan(Instant from, Instant to);

    @Query("select new com.bitandbyte.restaurant.repository.StatusCount(o.status, count(o)) "
            + "from CustomerOrder o group by o.status")
    List<StatusCount> countByStatusGrouped();

    // Finds unpaid orders that exceeded the payment timeout cutoff
    @Query("""
            select o from CustomerOrder o
            where o.status = :status
              and o.paymentMethod = :method
              and o.orderedAt < :cutoff
            """)
    List<CustomerOrder> findExpiredPendingOrders(OrderStatus status, PaymentMethod method, Instant cutoff);

    // Delivered orders for revenue calculation: COD or successful online payment
    default List<RevenueRow> findRevenueRows(Instant from, Instant to) {
        return findRevenueRows(from, to, OrderStatus.DELIVERED, PaymentMethod.COD, PaymentStatus.SUCCESS);
    }

    @Query("""
            select new com.bitandbyte.restaurant.repository.RevenueRow(o.deliveredAt, o.grandTotal)
            from CustomerOrder o
            where o.status = :delivered
              and o.deliveredAt >= :from and o.deliveredAt < :to
              and (o.paymentMethod = :cod
                   or exists (select p.id from Payment p where p.order = o and p.status = :success))
            """)
    List<RevenueRow> findRevenueRows(Instant from, Instant to, OrderStatus delivered, PaymentMethod cod,
                                     PaymentStatus success);
}
