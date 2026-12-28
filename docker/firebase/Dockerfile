FROM eclipse-temurin:25-jdk-noble AS java
FROM node:26.15.1-bookworm-slim

COPY --from=java /opt/java/openjdk /opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:${PATH}" CI=true
RUN npm install --global firebase-tools@16.0.1

USER node
WORKDIR /home/node
RUN firebase setup:emulators:firestore && firebase setup:emulators:ui
CMD ["firebase", "emulators:start", "--project", "demo-whohad", "--only", "auth,firestore"]
