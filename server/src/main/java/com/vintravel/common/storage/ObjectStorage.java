package com.vintravel.common.storage;

import java.io.IOException;

public interface ObjectStorage {
    void save(String key, byte[] bytes, String contentType) throws IOException;
    StoredObject read(String key) throws IOException;
    void delete(String key) throws IOException;
}
