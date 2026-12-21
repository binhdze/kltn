package com.vintravel;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.info.License;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableAsync
@EnableScheduling
@OpenAPIDefinition(
    info = @Info(
        title = "VinTravel API",
        version = "1.0.0",
        description = "API cho hệ thống VinTravel - Chat User↔Partner, Support Ticket User↔Admin, Booking, Payment, Service Catalog",
        contact = @Contact(name = "VinTravel Team"),
        license = @License(name = "Proprietary")
    ),
    servers = {
        @Server(url = "http://localhost:8080", description = "Local"),
        @Server(url = "/api", description = "API context")
    }
)
@SecurityScheme(
    name = "bearerAuth",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    in = SecuritySchemeIn.HEADER,
    description = "JWT Bearer token. Lấy từ endpoint /auth/login"
)
public class VinTravelApplication {
    public static void main(String[] args) {
        SpringApplication.run(VinTravelApplication.class, args);
    }
}
