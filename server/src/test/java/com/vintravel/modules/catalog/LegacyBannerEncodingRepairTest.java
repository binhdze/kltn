package com.vintravel.modules.catalog;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class LegacyBannerEncodingRepairTest {
    @Test
    void restoresVietnameseFromLegacyImportsAndPreservesExistingText() {
        String vietnamese = "Khám phá Vịnh Hạ Long";
        String misread = new String(vietnamese.getBytes(StandardCharsets.UTF_8), StandardCharsets.ISO_8859_1);
        String fixed = LegacyBannerEncodingRepair.restore(misread);

        assertThat(fixed).isEqualTo(vietnamese);
        assertThat(LegacyBannerEncodingRepair.restore(fixed)).isEqualTo(vietnamese);
        assertThat(LegacyBannerEncodingRepair.restore("Tour Nha Trang 2026")).isEqualTo("Tour Nha Trang 2026");
        assertThat(LegacyBannerEncodingRepair.restore("Âm nhạc mùa hè")).isEqualTo("Âm nhạc mùa hè");
    }
}
