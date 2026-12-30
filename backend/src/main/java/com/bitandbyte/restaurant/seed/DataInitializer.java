package com.bitandbyte.restaurant.seed;

import com.bitandbyte.restaurant.config.AdminProperties;
import com.bitandbyte.restaurant.config.KitchenProperties;
import com.bitandbyte.restaurant.config.SeedProperties;
import com.bitandbyte.restaurant.model.Category;
import com.bitandbyte.restaurant.model.MenuItem;
import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.CategoryRepository;
import com.bitandbyte.restaurant.repository.MenuItemRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds the admin account, the kitchen staff account, and the sample menu on start-up.
 * Safe to run on every start: accounts are created only if missing, and the menu only when
 * there are no categories. Existing users' passwords are never overwritten here.
 */
@Component
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final AdminPasswordGuard adminPasswordGuard;
    private final AdminProperties admin;
    private final KitchenProperties kitchen;
    private final SeedProperties seed;
    private final UserRepository users;
    private final CategoryRepository categories;
    private final MenuItemRepository menuItems;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(AdminPasswordGuard adminPasswordGuard, AdminProperties admin,
                           KitchenProperties kitchen, SeedProperties seed,
                           UserRepository users, CategoryRepository categories, MenuItemRepository menuItems,
                           PasswordEncoder passwordEncoder) {
        this.adminPasswordGuard = adminPasswordGuard;
        this.admin = admin;
        this.kitchen = kitchen;
        this.seed = seed;
        this.users = users;
        this.categories = categories;
        this.menuItems = menuItems;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        adminPasswordGuard.check();
        seedStaffAccount(admin.username(), admin.password(), admin.usesDefaultPassword(),
                AdminProperties.INSECURE_DEFAULT_PASSWORD, admin.email(), admin.phone(), admin.fullName(),
                Role.ADMIN, "admin");
        seedStaffAccount(kitchen.username(), kitchen.password(), kitchen.usesDefaultPassword(),
                KitchenProperties.INSECURE_DEFAULT_PASSWORD, kitchen.email(), kitchen.phone(), kitchen.fullName(),
                Role.KITCHEN, "kitchen");
        if (seed.menu()) {
            seedMenu();
        }
    }

    private void seedStaffAccount(String username, String password, boolean usesDefaultPassword,
                                  String defaultPassword, String email, String phone, String fullName,
                                  Role role, String label) {
        if (users.existsByUsernameIgnoreCase(username)) {
            return;
        }
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPhone(phone);
        user.setFullName(fullName);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        // The restaurant configured this address itself.
        user.setEmailVerified(true);
        users.save(user);
        if (usesDefaultPassword) {
            log.warn("Created {} account '{}' with the default password '{}'. Local dev only.",
                    label, username, defaultPassword);
        } else {
            log.info("Created {} account '{}'.", label, username);
        }
    }

    private void seedMenu() {
        if (categories.count() > 0) {
            return;
        }
        int order = 1;
        int itemCount = 0;
        for (MenuSeedData.SeedCategory seedCategory : MenuSeedData.CATEGORIES) {
            Category category = new Category();
            category.setName(seedCategory.name());
            category.setDescription(seedCategory.description());
            category.setImageUrl(MenuSeedData.placeholderImage(seedCategory.name()));
            category.setDisplayOrder(order++);
            categories.save(category);

            for (MenuSeedData.SeedItem seedItem : seedCategory.items()) {
                MenuItem item = new MenuItem();
                item.setCategory(category);
                item.setName(seedItem.name());
                item.setDescription(seedItem.description());
                item.setPrice(seedItem.priceValue());
                item.setImageUrl(MenuSeedData.placeholderImage(seedItem.name()));
                item.setVeg(seedItem.veg());
                item.setStockQuantity(MenuSeedData.DEFAULT_STOCK);
                menuItems.save(item);
                itemCount++;
            }
        }
        log.info("Seeded {} categories and {} menu items.", MenuSeedData.CATEGORIES.size(), itemCount);
    }
}
