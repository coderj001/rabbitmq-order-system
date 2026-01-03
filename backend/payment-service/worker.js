const amqp = require('amqplib');
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: String,
  status: String,
  paymentStatus: String,
  updatedAt: Date
});

const Order = mongoose.model('Order', orderSchema);

async function connectRabbitMQ() {
  let retries = 5;
  while (retries > 0) {
    try {
      const connection = await amqp.connect(process.env.RABBITMQ_URL);
      const channel = await connection.createChannel();
      
      await channel.assertQueue('payment_queue', { 
        durable: true,
        arguments: {
          'x-dead-letter-exchange': 'dlx_exchange',
          'x-dead-letter-routing-key': 'dead_letter'
        }
      });
      await channel.prefetch(1); // Process one message at a time
      
      console.log('💳 Payment Service: Waiting for orders...');

      channel.consume('payment_queue', async (msg) => {
        if (msg !== null) {
          try {
            const orderData = JSON.parse(msg.content.toString());
            console.log(`💳 Processing payment for order: ${orderData.orderId}`);

            // Simulate payment processing (2-5 seconds)
            await new Promise(resolve => setTimeout(resolve, Math.random() * 3000 + 2000));

            // Simulate 90% success rate
            const success = Math.random() > 0.1;

            if (success) {
              // Update order status
              await Order.updateOne(
                { orderId: orderData.orderId },
                { 
                  $set: { 
                    paymentStatus: 'paid',
                    status: 'payment_processed',
                    updatedAt: new Date()
                  }
                }
              );

              console.log(`✅ Payment successful for order: ${orderData.orderId}`);
              
              // Acknowledge the message
              channel.ack(msg);

            } else {
              console.log(`❌ Payment failed for order: ${orderData.orderId}`);
              
              await Order.updateOne(
                { orderId: orderData.orderId },
                { 
                  $set: { 
                    paymentStatus: 'failed',
                    status: 'failed',
                    updatedAt: new Date()
                  }
                }
              );

              // Reject and send to dead letter queue
              channel.nack(msg, false, false);
            }

          } catch (error) {
            console.error('Error processing payment:', error);
            // Reject and requeue on error
            channel.nack(msg, false, true);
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
    console.log('✅ Payment Service: Connected to MongoDB');
    return connectRabbitMQ();
  })
  .catch(err => {
    console.error('❌ Payment Service error:', err);
    process.exit(1);
  });
