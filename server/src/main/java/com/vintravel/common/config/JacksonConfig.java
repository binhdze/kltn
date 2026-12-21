package com.vintravel.common.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.web.filter.CharacterEncodingFilter;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Jackson: SNAKE_CASE cho request và response.
 * FE gửi/nhận đều dùng snake_case: access_token, image_url, display_order, ...
 *
 * Đồng thực hiên đăng ký JavaTimeModule để parse/serialize đúng
 * LocalTime, LocalDate, LocalDateTime (vd: "14:30:00", "2026-01-15T10:00:00").
 * Nếu thiếu module này, LocalTime/LocalDateTime bị parse thành array [hour, min, sec]
 * → DB lưu sai, FE hiển thị lỗi.
 *
 * QUAN TRONG: ép Content-Type response có charset=UTF-8 để browser/axios
 * decode tiếng Việt đúng. Nếu thiếu, mặc định là ISO-8859-1 → mojibake
 * ("Khám phá" thành "KhÃ­m phÃ¡").
 */
@Configuration
public class JacksonConfig implements WebMvcConfigurer {

    @Bean
    public CharacterEncodingFilter characterEncodingFilter() {
        CharacterEncodingFilter filter = new CharacterEncodingFilter();
        filter.setEncoding("UTF-8");
        filter.setForceEncoding(true);
        filter.setForceRequestEncoding(true);
        filter.setForceResponseEncoding(true);
        return filter;
    }

    @Bean
    @Primary
    public ObjectMapper objectMapper() {
        return Jackson2ObjectMapperBuilder.json()
            .propertyNamingStrategy(PropertyNamingStrategies.SNAKE_CASE)
            .modulesToInstall(new JavaTimeModule())
            .featuresToDisable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
            .build();
    }

    @Override
    public void extendMessageConverters(List<org.springframework.http.converter.HttpMessageConverter<?>> converters) {
        // Tìm và replace JSON converter bằng bản UTF-8
        for (int i = 0; i < converters.size(); i++) {
            org.springframework.http.converter.HttpMessageConverter<?> c = converters.get(i);
            if (c instanceof MappingJackson2HttpMessageConverter jackson) {
                MappingJackson2HttpMessageConverter utf8 = new MappingJackson2HttpMessageConverter(objectMapper());
                utf8.setSupportedMediaTypes(List.of(
                    new MediaType("application", "json", StandardCharsets.UTF_8),
                    new MediaType("application", "*+json", StandardCharsets.UTF_8)
                ));
                utf8.setDefaultCharset(StandardCharsets.UTF_8);
                converters.set(i, utf8);
            } else if (c instanceof StringHttpMessageConverter string) {
                string.setDefaultCharset(StandardCharsets.UTF_8);
            }
        }
    }
}
