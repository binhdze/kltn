package com.vintravel.common.api;

import com.vintravel.common.storage.LocalObjectStorage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockMultipartFile;
import java.nio.file.Path;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;

class UploadControllerTest {
    @TempDir Path directory;

    @Test void imageSurvivesControllerRestart() throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", output);
        var request = new MockHttpServletRequest();
        request.setServletPath("/uploads/images");
        var controller = new UploadController(new LocalObjectStorage(directory.toString()));
        var result = controller.upload(new MockMultipartFile("file", "../../photo.png", "image/png", output.toByteArray()), request);
        String name = result.get("url").substring("/uploads/files/".length());
        var response = new UploadController(new LocalObjectStorage(directory.toString())).read(name);
        assertArrayEquals(output.toByteArray(), response.getBody().getContentAsByteArray());
        assertEquals("image/png", response.getHeaders().getFirst("Content-Type"));
    }

    @Test void rejectsFakeImagesAndOversizedFiles() throws Exception {
        var controller = new UploadController(new LocalObjectStorage(directory.toString()));
        var request = new MockHttpServletRequest();
        request.setServletPath("/uploads/images");
        assertThrows(ApiException.class, () -> controller.upload(new MockMultipartFile("file", "fake.png", "image/png", "<script>bad</script>".getBytes()), request));
        assertThrows(ApiException.class, () -> controller.upload(new MockMultipartFile("file", new byte[5 * 1024 * 1024 + 1]), request));
        assertThrows(ApiException.class, () -> controller.read("../../application.yml"));
    }

    @Test void pdfIsOnlyAllowedForLicenses() throws Exception {
        var controller = new UploadController(new LocalObjectStorage(directory.toString()));
        var request = new MockHttpServletRequest();
        var file = new MockMultipartFile("file", "license.pdf", "application/pdf", "%PDF-1.7\n%%EOF".getBytes());
        request.setServletPath("/uploads/images");
        assertThrows(ApiException.class, () -> controller.upload(file, request));
        request.setServletPath("/uploads/licenses");
        assertTrue(controller.upload(file, request).get("url").endsWith(".pdf"));
    }
}
