FROM rust:1.85-alpine AS builder
WORKDIR /src
COPY main.rs .
RUN rustc --test main.rs -o tests && ./tests && rustc -C target-feature=+crt-static -O main.rs -o classify
FROM scratch
COPY --from=builder /src/classify /classify
USER 65534:65534
ENTRYPOINT ["/classify"]
