# BountyHub 前端镜像（T-103）：构建 + nginx 托管（conf 由 compose 挂载 deploy/nginx.conf）
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
