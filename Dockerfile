FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html officer.html app.js nlu.js i18n.js store.js style.css /usr/share/nginx/html/
EXPOSE 3000
