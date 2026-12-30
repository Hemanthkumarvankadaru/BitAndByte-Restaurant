package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.auth.UpdateProfileRequest;
import com.bitandbyte.restaurant.dto.auth.UserResponse;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.security.CurrentUser;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The logged-in customer's own profile. Always acts on {@link CurrentUser}, never on an id from the request. */
@Service
public class ProfileService {

    private final UserRepository users;
    private final CurrentUser currentUser;
    private final EmailVerificationService verification;

    public ProfileService(UserRepository users, CurrentUser currentUser, EmailVerificationService verification) {
        this.users = users;
        this.currentUser = currentUser;
        this.verification = verification;
    }

    @Transactional(readOnly = true)
    public UserResponse get() {
        return toResponse(me());
    }

    @Transactional
    public UserResponse update(UpdateProfileRequest request) {
        User user = me();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists");
        }
        if (users.existsByPhoneAndIdNot(request.phone(), user.getId())) {
            throw ApiException.conflict("PHONE_TAKEN", "An account with this phone number already exists");
        }
        boolean emailChanged = !email.equalsIgnoreCase(user.getEmail());
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone());
        user.setAge(request.age());
        user.setGender(request.gender());
        users.saveAndFlush(user);
        if (emailChanged) {
            verification.onEmailChanged(user);
        }
        return toResponse(user);
    }

    private UserResponse toResponse(User user) {
        return UserResponse.from(user, verification.mustVerify(user));
    }

    private User me() {
        Long id = currentUser.id();
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
    }
}
