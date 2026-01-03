# Copilot Instructions for RabbitMQ Order Processing System

## Project Overview

- This is a MERN stack microservices demo for e-commerce order processing, showcasing advanced RabbitMQ messaging patterns.
- Major components: React frontend, API Gateway (Express), Payment/Inventory/Notification workers, RabbitMQ, MongoDB.

## Architecture & Data Flow

- **Frontend** (frontend/): React app for order creation and status tracking.
- **API Gateway** (backend/api-gateway/): Receives REST requests, validates and stores orders, publishes messages to RabbitMQ using direct, fanout, and topic exchanges.
- **Workers** (backend/payment-service/, backend/inventory-service/, backend/notification-service/): Each consumes from specific queues, processes business logic, updates MongoDB, and acknowledges/nacks messages.
- **RabbitMQ**: Central message broker. Exchanges/queues:
  - `orders_direct` (direct): routes to `payment_queue`, `inventory_queue`
  - `notifications_fanout` (fanout): broadcasts to `notification_queue`
  - `orders_topic` (topic): category-based routing
  - `dead_letter_queue`: for failed payments
- **MongoDB**: Stores order and notification data. Status fields are updated by services.

## Developer Workflows

- **Start all services:**
  ```bash
  podman-compose up --build
  ```
- **Access points:**
  - Frontend: http://localhost:3000
  - API: http://localhost:5000
  - RabbitMQ UI: http://localhost:15672 (admin/password123)
- **Logs:**
  ```bash
  podman-compose logs -f
  podman logs -f payment-service
  ```
- **Order flow:**
  1. Frontend POSTs to API Gateway
  2. API Gateway publishes to RabbitMQ
  3. Workers process messages, update MongoDB, and send notifications

## Project-Specific Patterns

- **Order status lifecycle:** `pending → payment_processed → inventory_checked → completed/failed`
- **Message ack/nack:**
  - `ack` on success
  - `nack` with requeue or dead-letter on failure
- **Simulated failures:**
  - Payment: 10% fail, triggers dead-letter
  - Inventory: 5% fail, order marked failed
- **Category routing:** Topic exchange keys: `orders.electronics`, `orders.clothing`, etc.
- **Durability:** All queues/messages are durable/persistent.

## Key Files & Directories

- `backend/api-gateway/server.js`: API endpoints, RabbitMQ publisher logic
- `backend/api-gateway/rabbitmq/publisher.js`: Message publishing patterns
- `backend/payment-service/worker.js`: Payment logic, DLQ handling
- `backend/inventory-service/worker.js`: Inventory logic, requeue pattern
- `backend/notification-service/worker.js`: Notification logic
- `frontend/src/App.jsx`: Main React UI
- `podman-compose.yml`: Service orchestration

## Conventions

- Use environment variables for credentials/URLs (see Dockerfiles and compose file)
- All inter-service comms via RabbitMQ; no direct service-to-service HTTP
- MongoDB is the single source of truth for order state

---

For more, see the [README.md](../README.md) and service source files for implementation details.
