const amqp = require('amqplib');
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: String,
  notifications: Array
});

const Order = mongoose.model('Order', orderSchema);

async function connectRabbitMQ() {
  let retries = 5;
  while (retries > 0) {
    try {
      const connection = await amqp.connect(process.env.RABBITMQ_URL);
      const channel = await connection.createChannel();
      
      await channel.assertQueue('notification_queue', { durable: true });
      
      console.log('🔔 Notification Service: Waiting for notifications...');

      channel.consume('notification_queue', async (msg) => {
        if (msg !== null) {
          try {
            const notification = JSON.parse(msg.content.toString());
            console.log(`🔔 New notification: ${notification.type} - ${notification.message}`);

            // Store notification in database
            if (notification.orderId) {
              await Order.updateOne(
                { orderId: notification.orderId },
                { 
                  $push: { 
                    notifications: {
                      message: notification.message,
                      timestamp: new Date()
                    }
                  }
                }
              );
            }

            // Simulate sending notification (email, SMS, push, etc.)
            await new Promise(resolve => setTimeout(resolve, 500));
            
            console.log(`✅ Notification sent: ${notification.message}`);
            channel.ack(msg);

          } catch (error) {
            console.error('Error sending notification:', error);
            channel.ack(msg); // Ack anyway to avoid infinite retries
          }
        }
      });

      return;

    } catch (error) {
      retries--;
      if (retries === 0) throw error;
      console.log(`Retrying RabbitMQ connection... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Notification Service: Connected to MongoDB');
    return connectRabbitMQ();
  })
  .catch(err => {
    console.error('❌ Notification Service error:', err);
    process.exit(1);
  });
