FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/
ENV PORT=3000
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
