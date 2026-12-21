package com.vintravel.common.config;

import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Slf4j
@Order(0) // chạy đầu tiên
@Component
@Profile("!prod")
@RequiredArgsConstructor
public class DataFixRunner implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;

    @Override
    public void run(String... args) {
        // Generate correct BCrypt hash for "123456"
        String plainPassword = "123456";
        String correctHash = encoder.encode(plainPassword);
        // Update test users with correct hash
        String[] testEmails = {"user@test.com", "admin@test.com", "partner@test.com"};
        for (String email : testEmails) {
            Optional<User> userOpt = userRepo.findByEmail(email);
            if (userOpt.isPresent()) {
                User u = userOpt.get();
                u.setPasswordHash(correctHash);
                userRepo.save(u);
                log.info("[DataFixRunner] Updated password for {}", email);
            }
        }

        // Update roles and names
        userRepo.findByEmail("admin@test.com").ifPresent(u -> {
            u.setRole(User.Role.admin);
            u.setFullName("Quản trị viên");
            userRepo.save(u);
            log.info("[DataFixRunner] Updated admin@test.com role to ADMIN and name to Quản trị viên");
        });

        userRepo.findByEmail("partner@test.com").ifPresent(u -> {
            u.setRole(User.Role.partner);
            u.setFullName("Đối tác Test");
            userRepo.save(u);
            log.info("[DataFixRunner] Updated partner@test.com role to PARTNER and name to Đối tác Test");
        });

        userRepo.findByEmail("user@test.com").ifPresent(u -> {
            u.setRole(User.Role.user);
            u.setFullName("Người dùng Test");
            userRepo.save(u);
        });

        userRepo.findByEmail("nguyenvana@test.com").ifPresent(u -> {
            u.setRole(User.Role.user);
            u.setFullName("Nguyễn Văn A");
            userRepo.save(u);
        });
    }
}
