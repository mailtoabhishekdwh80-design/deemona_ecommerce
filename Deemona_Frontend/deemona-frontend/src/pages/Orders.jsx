import React, { useState, useEffect } from 'react';
import { Orders as OrdersAPI } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Orders.css';

const Orders = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('past 3 months');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { add: toast } = useToast();

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('access_token');      
      if (!token) {
        navigate('/auth');
        return;
      }

      const API_URL = import.meta.env.VITE_API_URL || 'https://deemona-api.onrender.com/api';
      const response = await axios.get(`${API_URL}/orders`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const formattedOrders = (response.data.data?.orders || response.data.orders || []).map(order => ({
        orderId: order.orderid || order.order_id || order.OrderID,
        orderDate: new Date(order.orderdate || order.order_date || order.OrderDate).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }),
        total: parseFloat(order.totalamount || order.total_amount || order.TotalAmount || 0),
        currency: '₹',
        shipTo: order.customername || order.customer_name || 'Customer',
        status: getOrderStatus(order.status || order.order_status || order.Status),
        deliveryDate: (order.estimateddeliverydate || order.delivery_date) ? 
          new Date(order.estimateddeliverydate || order.delivery_date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long'
          }) : null,
        deliveryNote: order.delivery_note,
        trackingAvailable: order.order_status !== 'pending',
        itemCount: parseInt(order.itemcount || order.item_count || 0),
        productName: order.firstproductname || order.product_name || 'Order Items',
        productImage: (() => {
          try {
            const imgs = JSON.parse(order.firstimageurls || '[]');
            return Array.isArray(imgs) ? imgs[0] : imgs;
          } catch { return null; }
        })()
      }));

      setOrders(formattedOrders);
      setLoading(false);

    } catch (err) {
      console.error('Failed to load orders:', err);
      setError('Failed to load orders. Please try again.');
      setLoading(false);
    }
  };

  const getOrderStatus = (status) => {
    const statusMap = {
      'pending': 'processing',
      'processing': 'arriving',
      'shipped': 'arriving',
      'delivered': 'delivered',
      'cancelled': 'cancelled'
    };
    return statusMap[status] || status;
  };

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'not-shipped') {
      return order.status === 'arriving' || order.status === 'processing';
    }
    if (activeTab === 'buy-again') {
      return false;
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return order.orderId.toString().toLowerCase().includes(query);
    }
    return true;
  });

  const handleSearch = () => {
    // Search is applied in real-time through filteredOrders
  };

  return (
    <div className="orders-page">
      <div className="breadcrumb">
        <Link to="/profile">Your Account</Link>
        <span className="separator">›</span>
        <span className="current">Your Orders</span>
      </div>

      <div className="orders-header">
        <h1>Your Orders</h1>
        <div className="search-section">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search all orders"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="search-btn" onClick={handleSearch}>
            Search Orders
          </button>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Orders
        </button>
        <button
          className={`tab ${activeTab === 'buy-again' ? 'active' : ''}`}
          onClick={() => setActiveTab('buy-again')}
        >
          Buy Again
        </button>
        <button
          className={`tab ${activeTab === 'not-shipped' ? 'active' : ''}`}
          onClick={() => setActiveTab('not-shipped')}
        >
          Not Yet Shipped
        </button>
      </div>

      <div className="filter-section">
        <span className="order-count">
          {filteredOrders.length} orders placed in
        </span>
        <select
          className="time-filter"
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
        >
          <option value="past 30 days">past 30 days</option>
          <option value="past 3 months">past 3 months</option>
          <option value="past 6 months">past 6 months</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
      </div>

      <div className="orders-list">
        {loading ? (
          <div className="loading">Loading your orders...</div>
        ) : error ? (
          <div className="error-message">
            <p>{error}</p>
            <button onClick={loadOrders} className="retry-btn">Retry</button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="no-orders">
            <p>No orders found</p>
            <Link to="/shop" className="shop-link">Start Shopping</Link>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} />
          ))
        )}
      </div>
    </div>
  );
};

const OrderCard = ({ order }) => {
  const [showShipTo, setShowShipTo] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const navigate = useNavigate();
  const { add: toast } = useToast();

  const handleViewDetails = (orderId) => {
    navigate(`/orders/${orderId}`);
  };

  const handleTrackPackage = (orderId) => {
    navigate(`/orders/${orderId}?tab=tracking`);
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const API_URL = import.meta.env.VITE_API_URL || 'https://deemona-api.onrender.com/api';
      
      await axios.patch(
        `${API_URL}/orders/${orderId}/cancel`,
        { reason: 'Customer request' },
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      // Update state - mark order as cancelled without page reload
      setOrders(prev => prev.map(o =>
        o.orderId === orderId
          ? { ...o, status: 'cancelled' }
          : o
      ));
      toast('Order cancelled successfully', 'success');
    } catch (error) {
      alert('Failed to cancel order. Please try again.');
    }
  };

  const handleWriteReview = (orderId) => {
    navigate(`/orders/${orderId}?action=review`);
  };

  const handleReturnItems = (orderId) => {
    navigate(`/orders/${orderId}?action=return`);
  };

  return (
    <div className="order-card">
      <div className="order-header">
        <div className="order-info-group">
          <div className="info-block">
            <div className="label">ORDER PLACED</div>
            <div className="value">{order.orderDate}</div>
          </div>
          <div className="info-block">
            <div className="label">TOTAL</div>
            <div className="value">
              {order.currency}{order.total.toFixed(2)}
            </div>
          </div>
          <div className="info-block ship-to">
            <div className="label">SHIP TO</div>
            <div 
              className="value dropdown-trigger" 
              onClick={() => setShowShipTo(!showShipTo)}
            >
              {order.shipTo} <span className="dropdown-arrow">▼</span>
            </div>
            {showShipTo && (
              <div className="dropdown-menu">
                <div className="dropdown-item">{order.shipTo}</div>
              </div>
            )}
          </div>
        </div>
        <div className="order-number-section">
          <div className="order-number">
            ORDER # {order.orderId}
          </div>
          <div className="order-actions-header">
            <span 
              className="link" 
              onClick={() => handleViewDetails(order.orderId)}
            >
              View order details
            </span>
            <span className="separator">|</span>
            <span 
              className="link dropdown-trigger" 
              onClick={() => setShowInvoice(!showInvoice)}
            >
              Invoice <span className="dropdown-arrow">▼</span>
            </span>
            {showInvoice && (
              <div className="dropdown-menu invoice-menu">
                <a 
                  href={`${import.meta.env.VITE_API_URL}/orders/${order.orderId}/invoice`}
                  className="dropdown-item"
                  download
                >
                  Download Invoice
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="delivery-status">
        {order.status === 'arriving' || order.status === 'processing' ? (
          <h3 className="status-arriving">
            {order.deliveryDate ? `Arriving ${order.deliveryDate}` : 'Processing'}
          </h3>
        ) : order.status === 'delivered' ? (
          <>
            <h3 className="status-delivered">
              Delivered {order.deliveryDate}
            </h3>
            {order.deliveryNote && (
              <p className="delivery-note">{order.deliveryNote}</p>
            )}
          </>
        ) : (
          <h3 className="status-other">{order.status}</h3>
        )}
      </div>

      <div className="order-summary" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0' }}>
        {order.productImage && (
          <img
            src={order.productImage}
            alt={order.productName}
            style={{ width: 130, height: 130, objectFit: 'cover', borderRadius: 8, border: '1px solid #ddd', flexShrink: 0 }}
            onError={e => e.target.style.display='none'}
          />
        )}
        <div>
          <p style={{ fontSize: 15, fontWeight: 600, color: '#0F1111', margin: '0 0 6px' }}>{order.productName}</p>
          <p className="item-count" style={{ margin: 0 }}>
            {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>
      </div>

      <div className="order-actions">
        {order.trackingAvailable && (
          <button 
            className="action-btn primary"
            onClick={() => handleTrackPackage(order.orderId)}
          >
            Track package
          </button>
        )}
        
        {(order.status === 'arriving' || order.status === 'processing') && (
          <button 
            className="action-btn secondary"
            onClick={() => handleCancelOrder(order.orderId)}
          >
            Request cancellation
          </button>
        )}
        
        <button 
          className="action-btn secondary"
          onClick={() => handleViewDetails(order.orderId)}
        >
          View order details
        </button>
        
        {order.status === 'delivered' && (
          <>
            <button 
              className="action-btn secondary"
              onClick={() => handleWriteReview(order.orderId)}
            >
              Write a product review
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => handleReturnItems(order.orderId)}
            >
              Return or replace items
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Orders;