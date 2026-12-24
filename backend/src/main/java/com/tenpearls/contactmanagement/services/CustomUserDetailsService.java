package com.tenpearls.contactmanagement.services;

import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(identifier)
                .or(() -> userRepository.findByPhone(identifier))
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        int tokenVersion = user.getTokenVersion() != null ? user.getTokenVersion() : 0;
        String username = user.getEmail() != null ? user.getEmail() : user.getPhone();
        return new CustomUserDetails(username, user.getPassword(), tokenVersion);
    }

    public static class CustomUserDetails extends org.springframework.security.core.userdetails.User {
        private final int tokenVersion;

        public CustomUserDetails(String username, String password, int tokenVersion) {
            super(username, password, List.of(new SimpleGrantedAuthority("ROLE_USER")));
            this.tokenVersion = tokenVersion;
        }

        public int getTokenVersion() {
            return tokenVersion;
        }
    }
}
