# =============================================================================
# VinTravel – Dockerfile cho backend Spring Boot 3
# Build image:  docker build -t vintravel-server -f server/Dockerfile .
# Chạy sau khi MySQL đã sẵn sàng:
#   docker run --rm -p 4000:4000 \
#     --network vintravel_default \
#     -e SPRING_DATASOURCE_URL=jdbc:mysql://vintravel-mysql:3306/vintravel?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true&characterEncoding=utf8&useUnicode=true \
#     -e SPRING_DATASOURCE_PASSWORD=root \
#     vintravel-server
# =============================================================================

# ---------- Stage 1: Build ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace/server

# Cache dependencies trước (tận dụng Docker layer cache)
COPY server/pom.xml .
RUN mvn -B -q dependency:go-offline

# Copy source và build JAR (skip test cho nhanh)
COPY server/src ./src
COPY public/images/catalog ../public/images/catalog
RUN mvn -B -q -DskipTests package

# ---------- Stage 2: Runtime ----------
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

# Tạo user non-root để chạy app (bảo mật)
RUN groupadd --system --gid 1001 spring \
    && useradd --system --uid 1001 --gid spring spring

COPY --from=build /workspace/server/target/*.jar app.jar
RUN mkdir -p /app/uploads && chown -R spring:spring /app

USER spring:spring
EXPOSE 4000

# Health check đơn giản qua actuator (cần bật nếu dùng)
# HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
#   CMD wget -qO- http://localhost:4000/api/actuator/health || exit 1

ENTRYPOINT ["java", \
    "-XX:+UseContainerSupport", \
    "-XX:MaxRAMPercentage=75.0", \
    "-Djava.security.egd=file:/dev/./urandom", \
    "-jar", "/app/app.jar"]