package com.bitandbyte.restaurant.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Turns on {@code @Scheduled} methods. Without it they are silently ignored.
 * Jobs: {@code service.PendingOrderCanceller} (cancels unpaid online orders after the timeout).
 */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
