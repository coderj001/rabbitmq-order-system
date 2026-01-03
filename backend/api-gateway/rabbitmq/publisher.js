const amqp = require('amqplib');

class RabbitMQPublisher {
  constructor(url) {
    this.url = url;
    this.connection = null;
    this.channel = null;
  }

  async connect() {
    try {
      // Connect with retry logic
      let retries = 5;
      while (retries > 0) {
        try {
          this.connection = await amqp.connect(this.url);
          this.channel = await this.connection.createChannel();
          break;
        } catch (error) {
          retries--;
          if (retries === 0) throw error;
          console.log(`Retrying RabbitMQ connection... (${retries} attempts left)`);
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }

      // Setup DIRECT Exchange for order routing
      await this.channel.assertExchange('orders_direct', 'direct', { durable: true });
      
      // Setup FANOUT Exchange for notifications
      await this.channel.assertExchange('notifications_fanout', 'fanout', { durable: true });
      
      // Setup TOPIC Exchange for category-based routing
      await this.channel.assertExchange('orders_topic', 'topic', { durable: true });

      // Setup queues
      await this.channel.assertQueue('payment_queue', { 
        durable: true,
        arguments: {
          'x-dead-letter-exchange': 'dlx_exchange',
          'x-dead-letter-routing-key': 'dead_letter'
        }
      });
      
      await this.channel.assertQueue('inventory_queue', { durable: true });
      await this.channel.assertQueue('notification_queue', { durable: true });
      
      // Dead Letter Queue
      await this.channel.assertExchange('dlx_exchange', 'direct', { durable: true });
      await this.channel.assertQueue('dead_letter_queue', { durable: true });
      await this.channel.bindQueue('dead_letter_queue', 'dlx_exchange', 'dead_letter');

      // Bind queues to exchanges
      await this.channel.bindQueue('payment_queue', 'orders_direct', 'orders.new');
      await this.channel.bindQueue('inventory_queue', 'orders_direct', 'orders.new');
      await this.channel.bindQueue('notification_queue', 'notifications_fanout', '');

      console.log('✅ RabbitMQ exchanges and queues configured');

    } catch (error) {
      console.error('❌ RabbitMQ connection error:', error);
      throw error;
    }
  }

  async publishOrder(routingKey, orderData) {
    try {
      const message = JSON.stringify(orderData);
      this.channel.publish(
        'orders_direct',
        routingKey,
        Buffer.from(message),
        { 
          persistent: true,
          contentType: 'application/json',
          timestamp: Date.now()
        }
      );
      console.log(`📤 Published order to ${routingKey}:`, orderData.orderId);
    } catch (error) {
      console.error('Error publishing order:', error);
      throw error;
    }
  }

  async publishNotification(notificationData) {
    try {
      const message = JSON.stringify(notificationData);
      this.channel.publish(
        'notifications_fanout',
        '',
        Buffer.from(message),
        { 
          persistent: true,
          contentType: 'application/json'
        }
      );
      console.log('📢 Broadcasted notification:', notificationData.type);
    } catch (error) {
      console.error('Error publishing notification:', error);
      throw error;
    }
  }

  async publishByCategory(routingKey, data) {
    try {
      const message = JSON.stringify(data);
      this.channel.publish(
        'orders_topic',
        routingKey,
        Buffer.from(message),
        { persistent: true }
      );
      console.log(`📦 Published to topic ${routingKey}`);
    } catch (error) {
      console.error('Error publishing to topic:', error);
    }
  }

  async close() {
    await this.channel.close();
    await this.connection.close();
  }
}

module.exports = RabbitMQPublisher;
