package com.bitandbyte.restaurant.seed;

import com.bitandbyte.restaurant.config.AdminProperties;
import com.bitandbyte.restaurant.config.KitchenProperties;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * Stops the app from starting with the well-known default staff credentials ({@code admin/admin}
 * or {@code kitchen/kitchen}) anywhere except the local {@code dev} profile. Set
 * {@code BITANDBYTE_ADMIN_PASSWORD} and {@code BITANDBYTE_KITCHEN_PASSWORD} to fix the error.
 */
@Component
public class AdminPasswordGuard {

    private final AdminProperties admin;
    private final KitchenProperties kitchen;
    private final Environment environment;

    public AdminPasswordGuard(AdminProperties admin, KitchenProperties kitchen, Environment environment) {
        this.admin = admin;
        this.kitchen = kitchen;
        this.environment = environment;
    }

    /** Throws when a default staff password is used outside the dev profile. */
    public void check() {
        if (environment.acceptsProfiles(Profiles.of("dev"))) {
            return;
        }
        String profiles = String.join(",", environment.getActiveProfiles());
        rejectDefault(admin.usesDefaultPassword(), "admin", AdminProperties.INSECURE_DEFAULT_PASSWORD,
                "BITANDBYTE_ADMIN_PASSWORD", profiles);
        rejectDefault(kitchen.usesDefaultPassword(), "kitchen", KitchenProperties.INSECURE_DEFAULT_PASSWORD,
                "BITANDBYTE_KITCHEN_PASSWORD", profiles);
    }

    private static void rejectDefault(boolean usesDefault, String account, String defaultPassword,
                                      String envVar, String profiles) {
        if (usesDefault) {
            throw new IllegalStateException(
                    "The " + account + " password is still the default '" + defaultPassword + "'. Set " + envVar
                            + " before running with profiles " + profiles + ".");
        }
    }
}
