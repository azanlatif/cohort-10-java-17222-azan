package com.tenpearls.contactmanagement.services;

import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User createUser(User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setTokenVersion(0);
        return userRepository.save(user);
    }

    public Optional<User> getByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public Optional<User> getByPhone(String phone) {
        return userRepository.findByPhone(phone);
    }

    public Optional<User> getByIdentifier(String identifier) {
        if (identifier == null || identifier.trim().isEmpty()) {
            return Optional.empty();
        }
        String trimmed = identifier.trim();
        return userRepository.findByEmail(trimmed)
                .or(() -> userRepository.findByPhone(trimmed));
    }

    public boolean verifyPassword(String rawPassword, String storedPasswordHash) {
        return storedPasswordHash != null
                && passwordEncoder.matches(rawPassword, storedPasswordHash);
    }

    public User updatePassword(User existingUser, String replacementPassword) {
        existingUser.setPassword(passwordEncoder.encode(replacementPassword));
        int currentVersion = existingUser.getTokenVersion() != null ? existingUser.getTokenVersion() : 0;
        existingUser.setTokenVersion(currentVersion + 1);
        return userRepository.save(existingUser);
    }
}
