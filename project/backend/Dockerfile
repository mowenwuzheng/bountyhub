# BountyHub 后端镜像（T-103）：ARG SERVICE 选择模块；多阶段构建
# BuildKit 缓存 maven 仓库，4 个服务镜像构建共享依赖缓存
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
ARG SERVICE
COPY . .
RUN --mount=type=cache,target=/root/.m2 mvn -q -B -pl ${SERVICE} -am package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
ARG SERVICE
COPY --from=build /build/${SERVICE}/target/${SERVICE}-0.1.0-SNAPSHOT.jar /app/app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
