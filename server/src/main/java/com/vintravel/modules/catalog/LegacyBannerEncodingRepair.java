package com.vintravel.modules.catalog;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import java.util.regex.Pattern;

/** Repairs UTF-8 banner text misread as latin1 by older database imports. */
@Component
@RequiredArgsConstructor
@Slf4j
public class LegacyBannerEncodingRepair implements ApplicationRunner {
    private static final Charset WINDOWS_1252 = Charset.forName("windows-1252");
    private static final Pattern LEGACY_MARKERS = Pattern.compile("Ã|Â|Æ°|Ä‘|á[º»]|â€|ðŸ");
    private final BannerRepository banners;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int repaired = 0;
        for (Banner banner : banners.findAll()) {
            String title = restore(banner.getTitle());
            String subtitle = restore(banner.getSubtitle());
            if (Objects.equals(title, banner.getTitle()) && Objects.equals(subtitle, banner.getSubtitle())) continue;
            banner.setTitle(title);
            banner.setSubtitle(subtitle);
            repaired++;
        }
        if (repaired > 0) log.info("Restored Vietnamese text in {} legacy banners", repaired);
    }

    static String restore(String text) {
        if (text == null || !LEGACY_MARKERS.matcher(text).find()) return text;
        var bytes = new ByteArrayOutputStream(text.length());
        var encoder = WINDOWS_1252.newEncoder();
        try {
            for (char character : text.toCharArray()) {
                if (character <= 0xFF) {
                    bytes.write(character);
                } else {
                    var encoded = encoder.encode(CharBuffer.wrap(new char[]{character}));
                    bytes.write(encoded.get());
                }
            }
            return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes.toByteArray())).toString();
        } catch (CharacterCodingException invalidLegacyText) {
            return text;
        }
    }
}
