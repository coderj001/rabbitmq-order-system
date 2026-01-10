const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const RabbitMQPublisher = require('./rabbitmq/publisher');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Schema
const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  items: [{ 
    name: String, 
    quantity: Number, 
    price: Number,
    category: String 
  }],
  totalAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'payment_processed', 'inventory_checked', 'completed', 'failed'],
    default: 'pending' 
  },
  paymentStatus: String,
  inventoryStatus: String,
  notifications: [{ message: String, timestamp: Date }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

let publisher;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Initialize RabbitMQ Publisher
async function initRabbitMQ() {
  publisher = new RabbitMQPublisher(process.env.RABBITMQ_URL);
  await publisher.connect();
  console.log('✅ RabbitMQ Publisher initialized');
}

// Routes
app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, items } = req.body;
    const orderId = `ORD-${Date.now()}`;
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const order = new Order({
      orderId,
      customerName,
      items,
      totalAmount,
      status: 'pending',
      paymentStatus: 'pending',
      inventoryStatus: 'pending'
    });

    await order.save();

    // Publish to RabbitMQ using DIRECT exchange
    await publisher.publishOrder('orders.new', {
      orderId,
      customerName,
      items,
      totalAmount,
      timestamp: new Date()
    });

    // Publish to FANOUT exchange for notifications
    await publisher.publishNotification({
      type: 'ORDER_CREATED',
      orderId,
      message: `New order ${orderId} created for ${customerName}`,
      timestamp: new Date()
    });

    // Publish to TOPIC exchange for category-based routing
    for (const item of items) {
      await publisher.publishByCategory(`orders.${item.category}`, {
        orderId,
        item: item.name,
        category: item.category,
        quantity: item.quantity
      });
    }

    res.status(201).json({ 
      success: true, 
      orderId, 
      message: 'Order created and published to queues' 
    });

  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const completedOrders = await Order.countDocuments({ status: 'completed' });
    const failedOrders = await Order.countDocuments({ status: 'failed' });

    res.json({
      success: true,
      stats: {
        total: totalOrders,
        pending: pendingOrders,
        completed: completedOrders,
        failed: failedOrders
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 5000;

initRabbitMQ().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
  });
});
