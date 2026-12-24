package com.tenpearls.contactmanagement.controller;

import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.services.UserService;
import com.tenpearls.contactmanagement.utils.JwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/user")
@CrossOrigin(origins = "${VITE_REACT_URL:http://localhost:5173}")
public class UserController {

    private final UserService userService;
    private final JwtUtil jwtUtil;

    // Constructor injection
    public UserController(UserService userService, JwtUtil jwtUtil) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
    }

    // Register a new user
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> createNewUser(@RequestBody User user) {
        Map<String, Object> response = new HashMap<>();

        try {
            user.setId(null);

            // Validate required fields
            String trimmedEmail = user.getEmail() != null && !user.getEmail().trim().isEmpty()
                    ? user.getEmail().trim()
                    : null;
            String trimmedPhone = user.getPhone() != null && !user.getPhone().trim().isEmpty()
                    ? user.getPhone().trim()
                    : null;

            if (user.getName() == null || user.getName().trim().isEmpty() ||
                    (trimmedEmail == null && trimmedPhone == null) ||
                    user.getPassword() == null || user.getPassword().trim().isEmpty()) {
                response.put("status", "error");
                response.put("message", "Name, password, and either email or phone number are required");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            // Trim values so length checks match persisted values
            user.setName(user.getName().trim());
            user.setEmail(trimmedEmail);
            user.setPhone(trimmedPhone);

            if (user.getName().length() > 50) {
                response.put("status", "error");
                response.put("message", "Name must not exceed 50 characters");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }
            if (trimmedEmail != null && trimmedEmail.length() > 100) {
                response.put("status", "error");
                response.put("message", "Email must not exceed 100 characters");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }
            if (trimmedPhone != null && trimmedPhone.length() > 20) {
                response.put("status", "error");
                response.put("message", "Phone number must not exceed 20 characters");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }
            if (passwordExceedsMaxLength(user.getPassword())) {
                response.put("status", "error");
                response.put("message", "Password must not exceed 72 UTF-8 bytes");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            // Check if email or phone already exists
            if (trimmedEmail != null && userService.getByEmail(trimmedEmail).isPresent()) {
                response.put("status", "error");
                response.put("message", "Email is already registered");
                return new ResponseEntity<>(response, HttpStatus.CONFLICT);
            }
            if (trimmedPhone != null && userService.getByPhone(trimmedPhone).isPresent()) {
                response.put("status", "error");
                response.put("message", "Phone number is already registered");
                return new ResponseEntity<>(response, HttpStatus.CONFLICT);
            }

            // Save user and hide password in response
            User savedUser = userService.createUser(user);
            User responseUser = safeUserResponse(savedUser);

            response.put("status", "success");
            response.put("message", "User registered successfully");
            response.put("user", responseUser);
            return new ResponseEntity<>(response, HttpStatus.CREATED);

        } catch (DataIntegrityViolationException e) {
            log.warn("Registration data integrity violation: {}", e.getMostSpecificCause().getMessage());
            String causeMsg = e.getMostSpecificCause().getMessage();
            if (causeMsg != null && causeMsg.toLowerCase().contains("duplicate")) {
                response.put("status", "error");
                response.put("message", "Email or phone number is already registered");
                return new ResponseEntity<>(response, HttpStatus.CONFLICT);
            }
            response.put("status", "error");
            response.put("message", "Registration failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        } catch (Exception e) {
            log.error("Registration failed", e);
            response.put("status", "error");
            response.put("message", "Registration failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Authenticate existing user
    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody User user) {
        Map<String, Object> response = new HashMap<>();

        try {
            String userEmail = user.getEmail() != null ? user.getEmail().trim() : "";
            String userPhone = user.getPhone() != null ? user.getPhone().trim() : "";
            String identifier = !userEmail.isEmpty() ? userEmail : userPhone;
            String userPassword = user.getPassword();

            // Validate identifier (email or phone) and password
            if (identifier.isEmpty() ||
                    userPassword == null || userPassword.trim().isEmpty()) {
                response.put("status", "error");
                response.put("message", "Invalid email/phone or password");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            // Find user by email or phone
            Optional<User> userInDb = userService.getByIdentifier(identifier);
            if (userInDb.isEmpty()) {
                response.put("status", "error");
                response.put("message", "Invalid email/phone or password");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            // Verify password
            User loggedInUser = userInDb.get();
            if (!userService.verifyPassword(userPassword, loggedInUser.getPassword())) {
                response.put("status", "error");
                response.put("message", "Invalid email/phone or password");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            // Return JWT and user details without password
            int tokenVersion = loggedInUser.getTokenVersion() != null ? loggedInUser.getTokenVersion() : 0;
            String subject = loggedInUser.getEmail() != null ? loggedInUser.getEmail() : loggedInUser.getPhone();
            String token = jwtUtil.generateToken(subject, tokenVersion);
            User responseUser = safeUserResponse(loggedInUser);
            response.put("status", "success");
            response.put("message", "Login successful");
            response.put("token", token);
            response.put("user", responseUser);
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", "Login failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getCurrentUser(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            Optional<User> userInDb = userService.getByIdentifier(authentication.getName().trim());
            if (userInDb.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            response.put("status", "success");
            response.put("user", safeUserResponse(userInDb.get()));
            return new ResponseEntity<>(response, HttpStatus.OK);
        } catch (Exception e) {
            log.error("Failed to fetch current user", e);
            response.put("status", "error");
            response.put("message", "Failed to fetch user profile");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PutMapping("/update-pwd")
    public ResponseEntity<Map<String, Object>> updateUser(
            @RequestBody User user,
            Authentication authentication) {
        Map<String, Object> response = new HashMap<>();

        try {
            String replacementPassword = user.getPassword();
            if (replacementPassword == null || replacementPassword.trim().isEmpty()) {
                response.put("status", "error");
                response.put("message", "Replacement password is required");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }
            if (passwordExceedsMaxLength(replacementPassword)) {
                response.put("status", "error");
                response.put("message", "Password must not exceed 72 UTF-8 bytes");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            // Prefer the authenticated principal from the JWT over a caller-supplied identifier
            String authenticatedSubject = authentication != null ? authentication.getName() : null;
            String fallbackIdentifier = user.getEmail() != null && !user.getEmail().trim().isEmpty()
                    ? user.getEmail().trim()
                    : (user.getPhone() != null ? user.getPhone().trim() : null);
            String identifier = authenticatedSubject != null
                    ? authenticatedSubject.trim()
                    : fallbackIdentifier;
            Optional<User> userInDb = userService.getByIdentifier(identifier);

            if (userInDb.isEmpty()) {
                response.put("status", "error");
                response.put("message", "Password update denied");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            // Get existing user from database
            User existingUser = userInDb.get();

            // Require proof of control of the target account before changing anything.
            if (user.getCurrentPassword() == null
                    || !userService.verifyPassword(user.getCurrentPassword(), existingUser.getPassword())) {
                response.put("status", "error");
                response.put("message", "Password update denied");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            userService.updatePassword(existingUser, replacementPassword);

            response.put("status", "success");
            response.put("message", "Password updated successfully");
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", "Password update failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private User safeUserResponse(User user) {
        return User.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .createdAt(user.getCreatedAt())
                .password(null)
                .build();
    }

    private boolean passwordExceedsMaxLength(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > 72;
    }
}
