FROM node:24-alpine@sha256:6a1c190e17215d844926b0677f4bf87273ff7d5e54db06d3b5b5863ab0b09a3d AS build
WORKDIR /app
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web/ ./
ARG VERSION=dev
ARG VCS_REF=unknown
RUN VERSION="$VERSION" VCS_REF="$VCS_REF" node -e "require('node:fs').writeFileSync('public/version.json', JSON.stringify({version:process.env.VERSION,commit:process.env.VCS_REF,demo:true})+'\n')"
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
ARG VERSION=dev
ARG VCS_REF=unknown
LABEL org.opencontainers.image.title="EstanteGil Web" \
      org.opencontainers.image.description="Previa interativa da biblioteca escolar EstanteGil" \
      org.opencontainers.image.source="https://github.com/erickgustavo2025/estantegil" \
      org.opencontainers.image.version="$VERSION" \
      org.opencontainers.image.revision="$VCS_REF"
# Modelo: o entrypoint da imagem gera /etc/nginx/conf.d/default.conf trocando as variáveis abaixo.
# Compose: o serviço "api" e o DNS interno do Docker. Altare: veja docs/ALTARE.md.
ENV API_UPSTREAM=http://api:8081 \
    DNS_RESOLVER=127.0.0.11
COPY apps/web/nginx.conf /etc/nginx/templates/default.conf.template
COPY apps/web/security-headers.inc /etc/nginx/security-headers.inc
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1
