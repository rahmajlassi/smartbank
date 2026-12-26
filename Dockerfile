# Etape 1 : build avec Node
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build -- --configuration production

# Etape 2 : servir avec nginx
FROM nginx:alpine
COPY --from=build /app/dist/bna-project/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
