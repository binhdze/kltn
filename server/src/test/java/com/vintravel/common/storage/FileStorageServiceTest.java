package com.vintravel.common.storage;

import com.vintravel.common.api.ApiException;
import com.cloudinary.Cloudinary;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FileStorageServiceTest {
    @TempDir Path directory;

    @Test
    void mainUploadFlowUsesConfiguredObjectStorage() throws Exception {
        LocalObjectStorage objectStorage = new LocalObjectStorage(directory.toString());
        FileStorageService service = new FileStorageService(null, false, objectStorage, "local");
        ReflectionTestUtils.setField(service, "uploadDir", directory.toString());
        ReflectionTestUtils.setField(service, "baseUrl", "/api/files");
        service.init();

        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(3, 3, BufferedImage.TYPE_INT_RGB), "png", output);
        MockMultipartFile file = new MockMultipartFile(
            "file", "room.png", "image/png", output.toByteArray());

        FileStorageService.UploadResult uploaded = service.upload(file, "rooms");
        assertTrue(uploaded.url().startsWith("/api/files/rooms/"));
        assertTrue(uploaded.url().endsWith(".png"));
        assertNotNull(uploaded.publicId());
        assertArrayEquals(output.toByteArray(), service.read(uploaded.url()).bytes());

        service.delete(uploaded.url());
        assertThrows(ApiException.class, () -> service.read(uploaded.url()));
    }

    @Test
    void rejectsPathsOutsideConfiguredStorage() throws Exception {
        LocalObjectStorage objectStorage = new LocalObjectStorage(directory.toString());
        FileStorageService service = new FileStorageService(null, false, objectStorage, "local");
        ReflectionTestUtils.setField(service, "uploadDir", directory.toString());
        ReflectionTestUtils.setField(service, "baseUrl", "/api/files");
        service.init();

        assertThrows(ApiException.class, () -> service.read("https://example.com/file.png"));
        assertThrows(ApiException.class, () -> service.read("/api/files/../application.yml"));
        assertThrows(ApiException.class, () -> service.read("/api/files/rooms/./picture.jpg"));
        assertThrows(ApiException.class, () -> service.read("/api/files/rooms./picture.jpg"));
    }

    @Test
    void licensesUsePrivateObjectStorageAndPdfIsRejectedForPublicUploads() throws Exception {
        var cloud = mock(Cloudinary.class);
        var store = new LocalObjectStorage(directory.toString());
        var service = new FileStorageService(cloud, true, store, "local");
        ReflectionTestUtils.setField(service, "baseUrl", "/api/files");
        var file = new MockMultipartFile("file", "license.pdf", "application/pdf",
            "%PDF-1.7\n".getBytes(java.nio.charset.StandardCharsets.US_ASCII));

        assertThrows(ApiException.class, () -> service.upload(file, "avatars"));
        var uploaded = service.upload(file, "partner-licenses");
        assertTrue(uploaded.url().startsWith("/api/files/partner-licenses/"));
        assertThrows(ApiException.class, () -> new FileController(service).serve("/PARTNER-LICENSES/license.pdf"));
        verifyNoInteractions(cloud);
    }
}
