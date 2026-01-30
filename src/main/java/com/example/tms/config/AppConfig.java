package com.example.tms.config;

import com.example.tms.entity.Role;
import com.example.tms.entity.User;
import com.example.tms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class AppConfig {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Initialize default admin user if not exists.
     */
    @Bean
    public CommandLineRunner initDefaultAdmin() {
        return args -> {
            String adminEmail = "admin@tms.com";

            if (!userRepository.existsByEmail(adminEmail)) {
                User admin = User.builder()
                        .email(adminEmail)
                        .password(passwordEncoder.encode("admin123"))
                        .fullName("System Administrator")
                        .role(Role.ROLE_ADMIN)
                        .active(true)
                        .department("Administration")
                        .build();

                userRepository.save(admin);
                log.info("Default admin user created: {}", adminEmail);
                log.info("Default password: admin123 (please change after first login)");
            } else {
                log.info("Admin user already exists");
            }
        };
    }
}
