FROM nginx:1.27-alpine

RUN cat <<'EOF' > /etc/nginx/conf.d/default.conf
resolver 127.0.0.11 valid=10s ipv6=off;

server {
    listen 8080;
    server_name _;

    client_max_body_size 50M;

    error_page 502 503 504 = @service_unavailable;
    location @service_unavailable {
        default_type application/json;
        return 503 '{"error":"service_unavailable","code":503,"detail":"Upstream microservice is unreachable or starting up."}';
    }

    location = /health {
        default_type application/json;
        return 200 '{"status":"ok","service":"gateway"}';
    }

    location /api/auth/ {
        set $auth_upstream http://auth-service:8001;
        rewrite ^/api/auth/(.*)$ /$1 break;
        proxy_pass $auth_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /api/m1/ {
        set $m1_upstream http://module1-service:8002;
        rewrite ^/api/m1/(.*)$ /$1 break;
        proxy_pass $m1_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 120s;
    }

    location /api/m2/ {
        set $m2_upstream http://module2-service:8003;
        rewrite ^/api/m2/(.*)$ /$1 break;
        proxy_pass $m2_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 60s;
    }

    location /api/m3/ {
        set $m3_upstream http://module3-service:8004;
        rewrite ^/api/m3/(.*)$ /$1 break;
        proxy_pass $m3_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 90s;
    }

    location /api/m4/ {
        set $m4_upstream http://module4-service:8005;
        rewrite ^/api/m4/(.*)$ /$1 break;
        proxy_pass $m4_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 120s;
    }
}
EOF

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
