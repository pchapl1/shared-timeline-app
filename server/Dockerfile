FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Collect admin/static files at build time (needs a throwaway key).
RUN SECRET_KEY=build-only python manage.py collectstatic --noinput

EXPOSE 8080

# Daphne serves both the API and the live-update WebSockets.
CMD ["daphne", "-b", "0.0.0.0", "-p", "8080", "config.asgi:application"]
