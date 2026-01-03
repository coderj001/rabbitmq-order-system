# RabbitMQ Order Processing System

A complete MERN stack microservices application demonstrating RabbitMQ messaging patterns in a real-world e-commerce order processing scenario. This project showcases various RabbitMQ concepts including Direct Exchange, Fanout Exchange, Topic Exchange, Work Queues, Dead Letter Queues, and Message Acknowledgments.

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [RabbitMQ Concepts Demonstrated](#rabbitmq-concepts-demonstrated)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Quick Start Guide](#quick-start-guide)
7. [Detailed Walkthrough](#detailed-walkthrough)
8. [Testing the Application](#testing-the-application)
9. [Understanding the Message Flow](#understanding-the-message-flow)
10. [RabbitMQ Management Console](#rabbitmq-management-console)
11. [Troubleshooting](#troubleshooting)
12. [API Documentation](#api-documentation)
13. [Next Steps](#next-steps)

## 🎯 Project Overview

This is a complete order processing system that demonstrates RabbitMQ messaging patterns in a real-world e-commerce scenario. The system handles order placement, payment processing, inventory management, and notifications using message queues.

### Features Demonstrated:

- **Direct Exchange**: Order placement and routing to specific services
- **Fanout Exchange**: Broadcasting order notifications to all subscribers
- **Topic Exchange**: Category-based order routing (electronics, clothing, food, books)
- **Work Queues**: Distributed task processing across multiple workers
- **Dead Letter Queue**: Failed message handling and retry mechanisms
- **Message Acknowledgments**: Reliable message processing with ack/nack
- **Durable Queues**: Message persistence across broker restarts

## 🏗️ Architecture

```
┌─────────────┐
│   React     │
│  Frontend   │
│  (Port 3000)│
└──────┬──────┘
       │ HTTP REST API
       ▼
┌─────────────────┐
│   API Gateway   │
│  (Port 5000)    │
│  Express +      │
│  MongoDB        │
└────────┬────────┘
         │
         ▼
    ┌────────────┐
    │  RabbitMQ  │◄──────┐
    │  (Port     │       │
    │   5672)    │       │
    └─┬────┬───┬─┘       │
      │    │   │         │
      ▼    ▼   ▼         │
   ┌───┐ ┌───┐ ┌────┐   │
   │Pay│ │Inv│ │Noti│   │
   │Svc│ │Svc│ │Svc │   │
   └─┬─┘ └─┬─┘ └──┬─┘   │
     │     │      │      │
     └─────┴──────┴──────┘
              │
              ▼
         ┌─────────┐
         │ MongoDB │
         │(Port    │
         │ 27017)  │
         └─────────┘
```

### Components:

1. **Frontend (React)**: User interface for creating orders and viewing order status
2. **API Gateway (Express)**: REST API that receives orders and publishes messages to RabbitMQ
3. **Payment Service**: Worker that processes payment for orders
4. **Inventory Service**: Worker that checks and reserves inventory
5. **Notification Service**: Worker that sends notifications about order events
6. **RabbitMQ**: Message broker handling all inter-service communication
7. **MongoDB**: Database storing order information

## 🔑 RabbitMQ Concepts Demonstrated

### 1. **Direct Exchange** (`orders_direct`)
- **Purpose**: Routes messages to queues based on exact routing key match
- **Usage**: Order distribution to payment and inventory services
- **Routing Key**: `orders.new`
- **Bound Queues**: `payment_queue`, `inventory_queue`

### 2. **Fanout Exchange** (`notifications_fanout`)
- **Purpose**: Broadcasts messages to all bound queues (ignores routing keys)
- **Usage**: Sending notifications to all subscribers
- **Bound Queues**: `notification_queue`

### 3. **Topic Exchange** (`orders_topic`)
- **Purpose**: Routes messages based on pattern matching
- **Usage**: Category-based order routing
- **Routing Patterns**: `orders.electronics`, `orders.clothing`, `orders.food`, `orders.books`

### 4. **Work Queues**
- **Purpose**: Distribute tasks among multiple workers
- **Implementation**: Multiple instances can consume from the same queue
- **Load Balancing**: RabbitMQ distributes messages round-robin style

### 5. **Dead Letter Queue** (`dead_letter_queue`)
- **Purpose**: Handle failed messages that can't be processed
- **Trigger**: When payment processing fails (10% chance)
- **Configuration**: Set via queue arguments `x-dead-letter-exchange`

### 6. **Message Acknowledgments**
- **`channel.ack(msg)`**: Message processed successfully
- **`channel.nack(msg, false, false)`**: Send to dead letter queue (don't requeue)
- **`channel.nack(msg, false, true)`**: Requeue for retry

### 7. **Durable Queues & Persistent Messages**
- **Durable Queues**: Survive broker restarts (`{ durable: true }`)
- **Persistent Messages**: Survive broker restarts (`{ persistent: true }`)

## 📁 Project Structure

```
rabbitmq-order-system/
├── podman-compose.yml          # Container orchestration
├── README.md                   # This file
├── rabbitmq-order-system.txt   # Original specification
│
├── frontend/                   # React frontend application
│   ├── Dockerfile
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── index.js
│
└── backend/
    ├── api-gateway/            # Express API Gateway
    │   ├── Dockerfile
    │   ├── package.json
    │   ├── server.js
    │   └── rabbitmq/
    │       └── publisher.js
    │
    ├── payment-service/        # Payment processing worker
    │   ├── Dockerfile
    │   ├── package.json
    │   └── worker.js
    │
    ├── inventory-service/      # Inventory management worker
    │   ├── Dockerfile
    │   ├── package.json
    │   └── worker.js
    │
    └── notification-service/   # Notification worker
        ├── Dockerfile
        ├── package.json
        └── worker.js
```

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Podman** (or Docker) - Container runtime
- **Podman Compose** (or Docker Compose) - Container orchestration
- **Node.js 18+** (optional, for local development)
- **Git** (for cloning the repository)

### Installing Podman

**macOS:**
```bash
brew install podman
podman machine init
podman machine start
```

**Linux:**
```bash
# Ubuntu/Debian
sudo apt-get install podman podman-compose

# Fedora/RHEL
sudo dnf install podman podman-compose
```

**Windows:**
```bash
# Using Chocolatey
choco install podman

# Or download from: https://podman.io/getting-started/installation
```

## 🚀 Quick Start Guide

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd rabbitmq-order-system
```

### Step 2: Start All Services

```bash
podman-compose up --build
```

This command will:
- Build Docker images for all services
- Start MongoDB, RabbitMQ, and all microservices
- Set up networking between containers
- Create necessary volumes for data persistence

**Expected Output:**
```
✅ Connected to MongoDB
✅ RabbitMQ Publisher initialized
🚀 API Gateway running on port 5000
💳 Payment Service: Waiting for orders...
📦 Inventory Service: Waiting for orders...
🔔 Notification Service: Waiting for notifications...
```

### Step 3: Access the Application

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:5000
- **RabbitMQ Management**: http://localhost:15672
  - Username: `admin`
  - Password: `password123`

### Step 4: Create Your First Order

1. Open http://localhost:3000 in your browser
2. Fill in the customer name
3. Add items (name, quantity, price, category)
4. Click "Create Order"
5. Watch the order status update in real-time!

## 📖 Detailed Walkthrough

### Understanding the Order Flow

When you create an order through the frontend, here's what happens:

#### 1. **Order Creation** (Frontend → API Gateway)

```
User submits form → POST /api/orders → API Gateway receives request
```

The API Gateway:
- Validates the order data
- Calculates total amount
- Saves order to MongoDB with status `pending`
- Generates unique order ID (`ORD-{timestamp}`)

#### 2. **Message Publishing** (API Gateway → RabbitMQ)

The API Gateway publishes three types of messages:

**a) Direct Exchange - Order Processing**
```javascript
publisher.publishOrder('orders.new', orderData)
```
- Routing key: `orders.new`
- Exchange: `orders_direct`
- Queues: `payment_queue`, `inventory_queue`
- Purpose: Trigger payment and inventory processing

**b) Fanout Exchange - Notifications**
```javascript
publisher.publishNotification(notificationData)
```
- Exchange: `notifications_fanout`
- Queue: `notification_queue`
- Purpose: Broadcast order creation event

**c) Topic Exchange - Category Routing**
```javascript
publisher.publishByCategory(`orders.${item.category}`, itemData)
```
- Routing keys: `orders.electronics`, `orders.clothing`, etc.
- Exchange: `orders_topic`
- Purpose: Category-specific processing (extensible for future services)

#### 3. **Payment Processing** (Payment Service)

```
RabbitMQ → payment_queue → Payment Service Worker
```

The Payment Service:
- Consumes messages from `payment_queue`
- Simulates payment processing (2-5 seconds delay)
- 90% success rate (10% failure for demonstration)
- Updates MongoDB:
  - Success: `paymentStatus: 'paid'`, `status: 'payment_processed'`
  - Failure: `paymentStatus: 'failed'`, `status: 'failed'` → Dead Letter Queue
- Acknowledges message (`ack`) or rejects (`nack`)

#### 4. **Inventory Processing** (Inventory Service)

```
RabbitMQ → inventory_queue → Inventory Service Worker
```

The Inventory Service:
- Consumes messages from `inventory_queue`
- Checks if payment was processed first
- If payment successful:
  - Simulates inventory check (1-3 seconds delay)
  - 95% availability rate
  - Updates MongoDB: `inventoryStatus: 'reserved'`, `status: 'inventory_checked'`
  - If both payment and inventory complete → `status: 'completed'`
- If payment not ready → Requeues message (waits 2 seconds)
- Acknowledges message

#### 5. **Notification Processing** (Notification Service)

```
RabbitMQ → notification_queue → Notification Service Worker
```

The Notification Service:
- Consumes messages from `notification_queue`
- Stores notification in MongoDB
- Simulates sending notification (email/SMS/push)
- Acknowledges message

### Order Status Lifecycle

```
pending → payment_processed → inventory_checked → completed
   ↓                              ↓
failed (payment)            failed (inventory)
```

## 🧪 Testing the Application

### Test Scenario 1: Successful Order Flow

1. **Create an order** with:
   - Customer Name: "John Doe"
   - Items: 
     - Laptop, Quantity: 1, Price: 999.99, Category: Electronics
   
2. **Observe the status changes**:
   - Initial: `pending`
   - After ~2-5 seconds: `payment_processed` (if payment succeeds)
   - After ~1-3 seconds: `inventory_checked` (if inventory available)
   - Final: `completed`

3. **Check RabbitMQ Management Console**:
   - Go to http://localhost:15672
   - Navigate to "Queues" tab
   - Observe message counts decreasing as they're processed

### Test Scenario 2: Failed Payment

1. **Create multiple orders** (statistically, ~10% will fail)
2. **Watch for failed orders**:
   - Status changes to `failed`
   - Payment status shows `failed`
3. **Check Dead Letter Queue**:
   - In RabbitMQ Management → Queues → `dead_letter_queue`
   - Failed payment messages appear here

### Test Scenario 3: Category-Based Routing

1. **Create orders with different categories**:
   - Electronics: `orders.electronics`
   - Clothing: `orders.clothing`
   - Food: `orders.food`
   - Books: `orders.books`

2. **Check Topic Exchange**:
   - RabbitMQ Management → Exchanges → `orders_topic`
   - View message rates per routing key

### Monitoring Services

**View logs for each service:**

```bash
# All services
podman-compose logs -f

# Specific service
podman logs -f payment-service
podman logs -f inventory-service
podman logs -f notification-service
podman logs -f api-gateway
```

**Expected log patterns:**

```
💳 Processing payment for order: ORD-1234567890
✅ Payment successful for order: ORD-1234567890

📦 Checking inventory for order: ORD-1234567890
✅ Inventory reserved for order: ORD-1234567890
🎉 Order completed: ORD-1234567890

🔔 New notification: ORDER_CREATED - New order ORD-1234567890 created
✅ Notification sent: New order ORD-1234567890 created
```

## 🔍 Understanding the Message Flow

### Message Flow Diagram

```
┌──────────────┐
│   Frontend   │
└──────┬───────┘
       │ POST /api/orders
       ▼
┌──────────────┐
│ API Gateway  │
│              │
│ 1. Save to   │
│    MongoDB   │
│              │
│ 2. Publish   │
│    to RabbitMQ│
└──┬───────┬───┘
   │       │       │
   │       │       │
   ▼       ▼       ▼
┌─────┐ ┌─────┐ ┌─────┐
│Direct│ │Fanout│ │Topic│
│Exch. │ │Exch. │ │Exch.│
└──┬───┘ └──┬──┘ └──┬──┘
   │        │       │
   │        │       │
   ▼        ▼       ▼
┌─────┐ ┌─────┐ ┌─────┐
│Pay  │ │Notif│ │(Future│
│Queue│ │Queue│ │Services)│
└──┬──┘ └──┬──┘ └──────┘
   │       │
   │       │
   ▼       ▼
┌─────┐ ┌─────┐
│Pay  │ │Notif│
│Svc  │ │Svc  │
└──┬──┘ └─────┘
   │
   ▼
┌─────────┐
│ MongoDB │
└─────────┘
```

### Message Types

1. **Order Message** (Direct Exchange)
   ```json
   {
     "orderId": "ORD-1234567890",
     "customerName": "John Doe",
     "items": [...],
     "totalAmount": 999.99,
     "timestamp": "2024-01-01T12:00:00Z"
   }
   ```

2. **Notification Message** (Fanout Exchange)
   ```json
   {
     "type": "ORDER_CREATED",
     "orderId": "ORD-1234567890",
     "message": "New order ORD-1234567890 created for John Doe",
     "timestamp": "2024-01-01T12:00:00Z"
   }
   ```

3. **Category Message** (Topic Exchange)
   ```json
   {
     "orderId": "ORD-1234567890",
     "item": "Laptop",
     "category": "electronics",
     "quantity": 1
   }
   ```

## 🐰 RabbitMQ Management Console

### Accessing the Console

1. Navigate to http://localhost:15672
2. Login with:
   - Username: `admin`
   - Password: `password123`

### Key Features to Explore

#### 1. **Overview Tab**
- Connection and channel counts
- Message rates (publish, deliver, ack)
- Queue message counts

#### 2. **Connections Tab**
- Active connections from services
- Connection details and rates

#### 3. **Channels Tab**
- Active channels
- Channel-level message rates

#### 4. **Exchanges Tab**
View all exchanges:
- `orders_direct` - Direct exchange for order routing
- `notifications_fanout` - Fanout exchange for notifications
- `orders_topic` - Topic exchange for category routing
- `dlx_exchange` - Dead letter exchange

#### 5. **Queues Tab**
Monitor queue health:
- `payment_queue` - Payment processing queue
- `inventory_queue` - Inventory processing queue
- `notification_queue` - Notification queue
- `dead_letter_queue` - Failed messages queue

**Queue Metrics:**
- **Ready**: Messages waiting to be consumed
- **Unacked**: Messages being processed
- **Total**: Total messages processed
- **Message Rates**: Messages per second

#### 6. **Admin Tab**
- User management
- Virtual host management
- Policy management

### Useful Operations

**Publish a test message:**
1. Go to Exchanges → `orders_direct`
2. Click "Publish message"
3. Enter routing key: `orders.new`
4. Enter message payload (JSON)
5. Click "Publish message"

**Get messages from queue:**
1. Go to Queues → Select a queue
2. Click "Get messages"
3. Set "Ack mode" to "Nack message requeue true"
4. Click "Get messages"

## 🔧 Troubleshooting

### Issue: Services won't start

**Symptoms:** Containers exit immediately or fail to start

**Solutions:**
```bash
# Check logs
podman-compose logs

# Check if ports are already in use
lsof -i :3000  # Frontend
lsof -i :5000  # API Gateway
lsof -i :5672  # RabbitMQ
lsof -i :15672 # RabbitMQ Management
lsof -i :27017 # MongoDB

# Stop conflicting services or change ports in podman-compose.yml
```

### Issue: RabbitMQ connection errors

**Symptoms:** Services can't connect to RabbitMQ

**Solutions:**
```bash
# Check RabbitMQ health
podman exec -it rabbitmq rabbitmq-diagnostics ping

# Check RabbitMQ logs
podman logs rabbitmq

# Wait for RabbitMQ to be healthy (healthcheck takes ~10s)
# Services have retry logic (5 attempts with 5s delay)
```

### Issue: MongoDB connection errors

**Symptoms:** Services can't connect to MongoDB

**Solutions:**
```bash
# Check MongoDB status
podman exec -it mongodb mongosh -u admin -p password123

# Check MongoDB logs
podman logs mongodb

# Verify connection string format
# Should be: mongodb://admin:password123@mongodb:27017/orders?authSource=admin
```

### Issue: Frontend can't connect to API

**Symptoms:** Frontend shows connection errors

**Solutions:**
```bash
# Check API Gateway logs
podman logs api-gateway

# Verify REACT_APP_API_URL environment variable
# Should be: http://localhost:5000

# Check if API Gateway is running
curl http://localhost:5000/api/stats
```

### Issue: Messages not being processed

**Symptoms:** Messages stuck in queues

**Solutions:**
```bash
# Check if workers are running
podman ps | grep -E "payment|inventory|notification"

# Check worker logs
podman logs payment-service
podman logs inventory-service
podman logs notification-service

# Check queue bindings in RabbitMQ Management
# Go to Queues → Select queue → Bindings tab
```

### Issue: Dead Letter Queue has messages

**This is expected behavior!** Failed payments (10% chance) are sent to the dead letter queue.

**To inspect:**
```bash
# View messages in dead letter queue via RabbitMQ Management
# Or via CLI:
podman exec -it rabbitmq rabbitmqctl list_queues name messages
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000
```

### Endpoints

#### 1. Create Order
```http
POST /api/orders
Content-Type: application/json

{
  "customerName": "John Doe",
  "items": [
    {
      "name": "Laptop",
      "quantity": 1,
      "price": 999.99,
      "category": "electronics"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "orderId": "ORD-1234567890",
  "message": "Order created and published to queues"
}
```

#### 2. Get All Orders
```http
GET /api/orders
```

**Response:**
```json
{
  "success": true,
  "orders": [
    {
      "orderId": "ORD-1234567890",
      "customerName": "John Doe",
      "items": [...],
      "totalAmount": 999.99,
      "status": "completed",
      "paymentStatus": "paid",
      "inventoryStatus": "reserved",
      "createdAt": "2024-01-01T12:00:00Z",
      "updatedAt": "2024-01-01T12:05:00Z"
    }
  ]
}
```

#### 3. Get Order by ID
```http
GET /api/orders/:orderId
```

**Response:**
```json
{
  "success": true,
  "order": {
    "orderId": "ORD-1234567890",
    ...
  }
}
```

#### 4. Get Statistics
```http
GET /api/stats
```

**Response:**
```json
{
  "success": true,
  "stats": {
    "total": 100,
    "pending": 5,
    "completed": 90,
    "failed": 5
  }
}
```

## 🚀 Next Steps

### Enhancements You Can Add

1. **Authentication & Authorization**
   - Add JWT authentication
   - Implement role-based access control
   - Secure API endpoints

2. **Real-time Updates**
   - Add WebSocket support for live order updates
   - Use Socket.io or native WebSockets
   - Push status changes to frontend

3. **Monitoring & Observability**
   - Add Prometheus metrics
   - Integrate Grafana dashboards
   - Add distributed tracing (Jaeger/Zipkin)

4. **Testing**
   - Unit tests for each service
   - Integration tests for message flow
   - End-to-end tests

5. **Resilience Patterns**
   - Circuit breaker pattern
   - Retry mechanisms with exponential backoff
   - Bulkhead pattern for isolation

6. **API Documentation**
   - Add Swagger/OpenAPI documentation
   - Interactive API explorer

7. **Additional Services**
   - Shipping service (consuming from topic exchange)
   - Analytics service (consuming from fanout exchange)
   - Email service (consuming from notification queue)

8. **Message Patterns**
   - Request/Reply pattern for order confirmation
   - Priority queues for VIP customers
   - Delayed messages for scheduled processing

## 🛠️ Useful Commands

### Container Management

```bash
# Start all services
podman-compose up -d

# Start with build
podman-compose up --build

# Stop all services
podman-compose down

# Stop and remove volumes (clears data)
podman-compose down -v

# View logs
podman-compose logs -f

# View logs for specific service
podman-compose logs -f api-gateway

# Restart a service
podman-compose restart payment-service

# Scale a service (run multiple workers)
podman-compose up -d --scale payment-service=3
```

### Database Operations

```bash
# Access MongoDB shell
podman exec -it mongodb mongosh -u admin -p password123

# Inside MongoDB shell:
use orders
db.orders.find().pretty()
db.orders.countDocuments()
db.orders.deleteMany({})
```

### RabbitMQ Operations

```bash
# List queues
podman exec -it rabbitmq rabbitmqctl list_queues

# List exchanges
podman exec -it rabbitmq rabbitmqctl list_exchanges

# List bindings
podman exec -it rabbitmq rabbitmqctl list_bindings

# Purge a queue
podman exec -it rabbitmq rabbitmqctl purge_queue payment_queue

# Check RabbitMQ status
podman exec -it rabbitmq rabbitmq-diagnostics ping
```

### Development

```bash
# Run services locally (without containers)
cd backend/api-gateway
npm install
npm run dev

# Run frontend locally
cd frontend
npm install
npm start
```

## 📖 Additional Resources

- [RabbitMQ Tutorials](https://www.rabbitmq.com/tutorials)
- [AMQP Concepts](https://www.rabbitmq.com/amqp-0-9-1-concepts.html)
- [RabbitMQ Best Practices](https://www.rabbitmq.com/best-practices.html)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [React Documentation](https://react.dev/)

## 📝 License

This project is for educational purposes and demonstrates RabbitMQ messaging patterns in a microservices architecture.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**Happy Messaging! 🐰**

For questions or issues, please check the troubleshooting section or open an issue on GitHub.
