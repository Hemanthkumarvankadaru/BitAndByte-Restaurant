package com.bitandbyte.restaurant.dto.auth;

import com.bitandbyte.restaurant.model.Gender;
import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;

/**
 * Public view of an account. Never includes the password hash.
 *
 * @param mustVerifyEmail true while the user still has to verify their email address: a customer before
 *                        ordering, an admin before the address can reset their password
 */
public record UserResponse(
        Long id,
        String username,
        String email,
        String phone,
        String fullName,
        Integer age,
        Gender gender,
        Role role,
        boolean mustVerifyEmail) {

    public static UserResponse from(User user, boolean mustVerifyEmail) {
        return new UserResponse(user.getId(), user.getUsername(), user.getEmail(), user.getPhone(),
                user.getFullName(), user.getAge(), user.getGender(), user.getRole(),
                mustVerifyEmail);
    }
}
