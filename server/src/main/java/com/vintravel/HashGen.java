package com.vintravel;

import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class HashGen {
    public static void main(String[] args) {
        ConfigurableApplicationContext ctx = SpringApplication.run(VinTravelApplication.class, args);
        BCryptPasswordEncoder encoder = ctx.getBean(BCryptPasswordEncoder.class);

        String plain = "123456";
        String hash = encoder.encode(plain);
        System.out.println("Plain: " + plain);
        System.out.println("Hash:  " + hash);
        System.out.println("Match: " + encoder.matches(plain, hash));

        ctx.close();
    }
}
