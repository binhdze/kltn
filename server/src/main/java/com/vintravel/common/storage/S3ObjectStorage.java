package com.vintravel.common.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.ServerSideEncryption;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.URI;

@Component
@ConditionalOnProperty(name = "storage.type", havingValue = "s3")
public class S3ObjectStorage implements ObjectStorage {
    private final S3Client client;
    private final String bucket;

    public S3ObjectStorage(
        @Value("${storage.s3.bucket}") String bucket,
        @Value("${storage.s3.region:ap-southeast-1}") String region,
        @Value("${storage.s3.endpoint:}") String endpoint,
        @Value("${storage.s3.path-style-access:false}") boolean pathStyleAccess
    ) {
        if (bucket == null || bucket.isBlank()) throw new IllegalStateException("AWS_S3_BUCKET is required when STORAGE_TYPE=s3");
        var builder = S3Client.builder()
            .region(Region.of(region))
            .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(pathStyleAccess).build());
        if (endpoint != null && !endpoint.isBlank()) builder.endpointOverride(URI.create(endpoint));
        this.client = builder.build();
        this.bucket = bucket;
    }

    @Override
    public void save(String key, byte[] bytes, String contentType) {
        client.putObject(PutObjectRequest.builder()
            .bucket(bucket)
            .key(key)
            .contentType(contentType)
            .serverSideEncryption(ServerSideEncryption.AES256)
            .build(), RequestBody.fromBytes(bytes));
    }

    @Override
    public StoredObject read(String key) throws IOException {
        try {
            var response = client.getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(key).build());
            String contentType = response.response().contentType();
            return new StoredObject(response.asByteArray(), contentType == null ? "application/octet-stream" : contentType);
        } catch (NoSuchKeyException exception) {
            throw new FileNotFoundException(key);
        }
    }

    @Override
    public void delete(String key) {
        client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
    }
}
