# =============================================================================
# VinTravel – Dockerfile cho frontend (React + Vite → nginx)
# Build context: thư mục gốc project.
#   docker build -t vintravel-web -f Dockerfile .
# =============================================================================

# ---------- Stage 1: Build ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# URL API do trình duyệt gọi tới backend (host máy thật). Đổi khi deploy.
ARG VITE_API_URL=http://localhost:4000/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- Stage 2: Runtime ----------
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
