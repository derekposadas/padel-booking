# --- Etapa 1: compilar ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Primero solo el pom y el wrapper: así Docker cachea las dependencias entre builds
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src src
RUN ./mvnw -B -q -DskipTests package

# --- Etapa 2: imagen final, solo con el JRE y el .jar ---
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --uid 1001 spring
USER spring

COPY --from=build /app/target/padel-booking-api-*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
