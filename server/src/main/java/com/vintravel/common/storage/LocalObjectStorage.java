package com.vintravel.common.storage;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;

@Component
@ConditionalOnProperty(name = "storage.type", havingValue = "local", matchIfMissing = true)
public class LocalObjectStorage implements ObjectStorage {
    private final Path root;

    public LocalObjectStorage(@Value("${storage.local-directory:./uploads}") String directory) throws IOException {
        root = Paths.get(directory).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    @Override
    public void save(String key, byte[] bytes, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Files.write(target, bytes, StandardOpenOption.CREATE_NEW);
    }

    @Override
    public StoredObject read(String key) throws IOException {
        Path file = resolve(key);
        if (!Files.isRegularFile(file)) throw new java.io.FileNotFoundException(key);
        return new StoredObject(Files.readAllBytes(file), contentType(key));
    }

    @Override
    public void delete(String key) throws IOException {
        Files.deleteIfExists(resolve(key));
    }

    private Path resolve(String key) throws IOException {
        Path resolved = root.resolve(key).normalize();
        if (!resolved.startsWith(root)) throw new IOException("Invalid storage key");
        return resolved;
    }

    private String contentType(String key) {
        key = key.toLowerCase(java.util.Locale.ROOT);
        if (key.endsWith(".pdf")) return "application/pdf";
        if (key.endsWith(".png")) return "image/png";
        if (key.endsWith(".webp")) return "image/webp";
        if (key.endsWith(".gif")) return "image/gif";
        return "image/jpeg";
    }
}
