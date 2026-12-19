# Stage 1: Build React + Vite production bundle on Debian/glibc Node 22
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci && \
    npm install --no-save @rolldown/binding-linux-x64-gnu@1.5.1

COPY . .

# Empty string uses same-origin /api/* via Nginx reverse proxy
ENV VITE_API_BASE_URL=""
RUN npm run build

# Stage 2: Serve static bundle with Nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
