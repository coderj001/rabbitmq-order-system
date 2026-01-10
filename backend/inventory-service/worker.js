const amqp = require('amqplib');
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: String,
  status: String,
  inventoryStatus: String,
  updatedAt: Date
});

const Order = mongoose.model('Order', orderSchema);

async function connectRabbitMQ() {
  let retries = 5;
  while (retries > 0) {
    try {
      const connection = await amqp.connect(process.env.RABBITMQ_URL);
      const channel = await connection.createChannel();
      
      await channel.assertQueue('inventory_queue', { durable: true });
      await channel.prefetch(1);
      
      console.log('📦 Inventory Service: Waiting for orders...');

      channel.consume('inventory_queue', async (msg) => {
        if (msg !== null) {
          try {
            const orderData = JSON.parse(msg.content.toString());
            console.log(`📦 Checking inventory for order: ${orderData.orderId}`);

            // Simulate inventory check (1-3 seconds)
            await new Promise(resolve => setTimeout(resolve, Math.random() * 9000 + 1000));

            // Check if payment was processed first
            const order = await Order.findOne({ orderId: orderData.orderId });
            
            if (!order) {
              console.log(`⏳ Order not found yet: ${orderData.orderId}`);
              setTimeout(() => channel.nack(msg, false, true), 2000);
              return;
            }
            
            if (order.paymentStatus === 'paid') {
              // Simulate 75% inventory availability
              const available = Math.random() > 0.25;

              if (available) {
                await Order.updateOne(
                  { orderId: orderData.orderId },
                  { 
                    $set: { 
                      inventoryStatus: 'reserved',
                      status: 'inventory_checked',
                      updatedAt: new Date()
                    }
                  }
                );

                console.log(`✅ Inventory reserved for order: ${orderData.orderId}`);
                
                // Check if both payment and inventory are done
                const updatedOrder = await Order.findOne({ orderId: orderData.orderId });
                if (updatedOrder.paymentStatus === 'paid' && updatedOrder.inventoryStatus === 'reserved') {
                  await Order.updateOne(
                    { orderId: orderData.orderId },
                    { $set: { status: 'completed' } }
                  );
                  console.log(`🎉 Order completed: ${orderData.orderId}`);
                }

              } else {
                await Order.updateOne(
                  { orderId: orderData.orderId },
                  { 
                    $set: { 
                      inventoryStatus: 'unavailable',
                      status: 'failed',
                      updatedAt: new Date()
                    }
                  }
                );
                console.log(`❌ Inventory unavailable for order: ${orderData.orderId}`);
              }

              channel.ack(msg);

            } else {
              // Payment not processed yet, requeue
              console.log(`⏳ Waiting for payment: ${orderData.orderId}`);
              setTimeout(() => channel.nack(msg, false, true), 2000);
            }

          } catch (error) {
            console.error('Error checking inventory:', error);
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
    console.log('✅ Inventory Service: Connected to MongoDB');
    return connectRabbitMQ();
  })
  .catch(err => {
    console.error('❌ Inventory Service error:', err);
    process.exit(1);
  });
