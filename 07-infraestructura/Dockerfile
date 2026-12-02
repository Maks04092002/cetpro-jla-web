# Web institucional del CETPRO JLA.
# El contrato pide una imagen Arm64 con versión fija y sin secretos:
#   docker buildx build --platform linux/arm64 -f 07-infraestructura/Dockerfile -t cetpro-web:2.0.0 .
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY 06-implementacion ./06-implementacion
COPY imagen/img ./imagen/img

# Usuario sin privilegios (el de la imagen oficial de Node)
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "06-implementacion/backend/server.js"]
