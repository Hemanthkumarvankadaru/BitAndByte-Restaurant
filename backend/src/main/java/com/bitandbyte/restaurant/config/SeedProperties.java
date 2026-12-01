package com.bitandbyte.restaurant.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Controls first-start seeding, bound from {@code bitandbyte.seed.*}.
 *
 * @param menu when true, sample categories and dishes are inserted into an empty menu
 */
@ConfigurationProperties(prefix = "bitandbyte.seed")
public record SeedProperties(boolean menu) {
}
