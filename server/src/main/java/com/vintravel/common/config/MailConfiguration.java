package com.vintravel.common.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;
import java.security.KeyStore;
import java.util.Locale;
import java.util.Properties;

/** Cấu hình SMTP dùng Windows Root Store nhưng vẫn xác minh TLS và hostname. */
@Configuration
@Slf4j
public class MailConfiguration {

    @Bean
    @Primary
    public JavaMailSender javaMailSender(
        @Value("${spring.mail.host:smtp.gmail.com}") String host,
        @Value("${spring.mail.port:587}") int port,
        @Value("${spring.mail.username:}") String username,
        @Value("${spring.mail.password:}") String password,
        @Value("${spring.mail.properties.mail.smtp.auth:true}") boolean authenticate,
        @Value("${spring.mail.properties.mail.smtp.starttls.enable:true}") boolean startTls,
        @Value("${spring.mail.properties.mail.smtp.starttls.required:true}") boolean requireStartTls
    ) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(host);
        sender.setPort(port);
        sender.setUsername(username);
        // Google hiển thị App Password thành 4 nhóm có khoảng trắng; SMTP cần 16 ký tự liền nhau.
        sender.setPassword(password == null ? "" : password.replaceAll("\\s+", ""));
        sender.setDefaultEncoding("UTF-8");

        Properties properties = sender.getJavaMailProperties();
        properties.setProperty("mail.smtp.auth", Boolean.toString(authenticate));
        properties.setProperty("mail.smtp.starttls.enable", Boolean.toString(startTls));
        properties.setProperty("mail.smtp.starttls.required", Boolean.toString(requireStartTls));
        properties.put("mail.smtp.ssl.checkserveridentity", "true");
        properties.put("mail.smtp.connectiontimeout", "10000");
        properties.put("mail.smtp.timeout", "15000");
        properties.put("mail.smtp.writetimeout", "15000");

        SSLContext windowsContext = startTls ? windowsRootSslContext() : null;
        if (windowsContext != null) {
            properties.put("mail.smtp.ssl.socketFactory", windowsContext.getSocketFactory());
            log.info("[Email] SMTP TLS is using Windows Root Store");
        }
        return sender;
    }

    private SSLContext windowsRootSslContext() {
        if (!System.getProperty("os.name", "").toLowerCase(Locale.ROOT).contains("windows")) return null;
        try {
            KeyStore roots = KeyStore.getInstance("Windows-ROOT");
            roots.load(null, null);
            TrustManagerFactory trustManagers = TrustManagerFactory.getInstance(
                TrustManagerFactory.getDefaultAlgorithm());
            trustManagers.init(roots);
            SSLContext context = SSLContext.getInstance("TLS");
            context.init(null, trustManagers.getTrustManagers(), null);
            return context;
        } catch (Exception error) {
            log.warn("[Email] Cannot initialize Windows Root Store: {}", error.getMessage());
            return null;
        }
    }
}
