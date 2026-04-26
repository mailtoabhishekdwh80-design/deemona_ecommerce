with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace manual axios cancel with API layer
code = code.replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect } from 'react';\nimport { Orders as OrdersAPI } from '../api/index.js';"
)

# Replace the entire handleCancelOrder function
old_cancel = """  const handleCancelOrder = async (orderId) => {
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
  };"""

new_cancel = """  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await OrdersAPI.cancel(orderId);
      setOrders(prev => prev.map(o =>
        o.orderId === orderId ? { ...o, status: 'cancelled' } : o
      ));
      toast('Order cancelled successfully', 'success');
    } catch (error) {
      toast('Failed to cancel order. Please try again.', 'error');
    }
  };"""

code = code.replace(old_cancel, new_cancel)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "OrdersAPI.cancel" in code else "Pattern not found!")
