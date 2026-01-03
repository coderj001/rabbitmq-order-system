import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function App() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, failed: 0 });
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    items: [{ name: '', quantity: 1, price: 0, category: 'electronics' }]
  });

  useEffect(() => {
    fetchOrders();
    fetchStats();
    const interval = setInterval(() => {
      fetchOrders();
      fetchStats();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const response = await fetch(`${API_URL}/api/orders`);
      const data = await response.json();
      if (data.success) {
        setOrders(data.orders);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoadingOrders(false);
    }
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const response = await fetch(`${API_URL}/api/stats`);
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCreatingOrder(true);
    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        alert(`Order ${data.orderId} created successfully!`);
        setFormData({
          customerName: '',
          items: [{ name: '', quantity: 1, price: 0, category: 'electronics' }]
        });
        fetchOrders();
      }
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Failed to create order');
    } finally {
      setCreatingOrder(false);
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { name: '', quantity: 1, price: 0, category: 'electronics' }]
    });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = field === 'quantity' || field === 'price' ? parseFloat(value) : value;
    setFormData({ ...formData, items: newItems });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffa500',
      payment_processed: '#4169e1',
      inventory_checked: '#9370db',
      completed: '#28a745',
      failed: '#dc3545'
    };
    return colors[status] || '#6c757d';
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🛒 RabbitMQ Order Processing System</h1>
        <p>Real-time microservices with message queues</p>
      </header>

      <div className="stats-container">
        {loadingStats ? (
          <p>Loading stats...</p>
        ) : (
          <>
            <div className="stat-card">
              <h3>📊 Total Orders</h3>
              <p className="stat-number">{stats.total}</p>
            </div>
            <div className="stat-card">
              <h3>⏳ Pending</h3>
              <p className="stat-number">{stats.pending}</p>
            </div>
            <div className="stat-card">
              <h3>✅ Completed</h3>
              <p className="stat-number">{stats.completed}</p>
            </div>
            <div className="stat-card">
              <h3>❌ Failed</h3>
              <p className="stat-number">{stats.failed}</p>
            </div>
          </>
        )}
      </div>

      <div className="main-content">
        <div className="order-form">
          <h2>Create New Order</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Customer Name:</label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                required
              />
            </div>

            <h3>Items:</h3>
            {formData.items.map((item, index) => (
              <div key={index} className="item-group">
                <input
                  type="text"
                  placeholder="Product Name"
                  value={item.name}
                  onChange={(e) => updateItem(index, 'name', e.target.value)}
                  required
                />
                <input
                  type="number"
                  placeholder="Quantity"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  min="1"
                  required
                />
                <input
                  type="number"
                  placeholder="Price"
                  value={item.price}
                  onChange={(e) => updateItem(index, 'price', e.target.value)}
                  min="0"
                  step="0.01"
                  required
                />
                <select
                  value={item.category}
                  onChange={(e) => updateItem(index, 'category', e.target.value)}
                >
                  <option value="electronics">Electronics</option>
                  <option value="clothing">Clothing</option>
                  <option value="food">Food</option>
                  <option value="books">Books</option>
                </select>
                <button type="button" onClick={() => removeItem(index)} className="btn-remove-item">X</button>
              </div>
            ))}

            <button type="button" onClick={addItem} className="btn-secondary">
              + Add Item
            </button>
            <button type="submit" className="btn-primary" disabled={creatingOrder}>
              {creatingOrder ? 'Creating Order...' : 'Create Order'}
            </button>
          </form>
        </div>

        <div className="orders-list">
          <h2>Recent Orders (Auto-refreshing)</h2>
          {loadingOrders ? (
            <p>Loading orders...</p>
          ) : (
            <div className="orders-container">
              {orders.length === 0 ? (
                <p>No orders yet. Create one!</p>
              ) : (
                orders.map(order => (
                  <div key={order.orderId} className="order-card">
                    <div className="order-header">
                      <h3>{order.orderId}</h3>
                      <span 
                        className="status-badge" 
                        style={{ backgroundColor: getStatusColor(order.status) }}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p><strong>Customer:</strong> {order.customerName}</p>
                    <p><strong>Total:</strong> ${order.totalAmount.toFixed(2)}</p>
                    <p><strong>Items:</strong></p>
                      <ul>
                        {order.items.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            {item.name} (x{item.quantity}) - ${item.price.toFixed(2)}
                          </li>
                        ))}
                      </ul>
                    <div className="order-details">
                      <span>💳 Payment: {order.paymentStatus || 'pending'}</span>
                      <span>📦 Inventory: {order.inventoryStatus || 'pending'}</span>
                    </div>
                    <p className="order-time">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="App-footer">
        <p>🐰 Powered by RabbitMQ | MongoDB | Express | React | Node.js</p>
        <p>Access RabbitMQ Management: <a href="http://localhost:15672" target="_blank" rel="noreferrer">http://localhost:15672</a></p>
      </footer>
    </div>
  );
}

export default App;
