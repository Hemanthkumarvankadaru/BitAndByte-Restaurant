package com.bitandbyte.restaurant.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Turns on {@code @Async} and gives emails their own small thread pool, so a slow mail server
 * never holds up a customer's request or other background work.
 */
@Configuration
@EnableAsync
public class EmailConfig {

    public static final String EMAIL_EXECUTOR = "emailExecutor";

    private static final Logger log = LoggerFactory.getLogger(EmailConfig.class);

    // Not a default candidate: Spring Boot still creates its own general-purpose executor.
    @Bean(name = EMAIL_EXECUTOR, defaultCandidate = false)
    ThreadPoolTaskExecutor emailExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setThreadNamePrefix("email-");
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(500);
        // When the queue is full, drop the email rather than slow down orders.
        executor.setRejectedExecutionHandler((task, pool) -> log.error("Email queue is full. One email was dropped."));
        // On shutdown, finish the emails already queued.
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        return executor;
    }
}
