with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix cancel to update state instead of reloading page
code = code.replace(
    """      await axios.patch(
        `${API_URL}/orders/${orderId}/cancel`,
        {},
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      alert('Order cancelled successfully');
      window.location.reload();
    } catch (error) {
      alert('Failed to cancel order. Please try again.');
    }""",
    """      await axios.patch(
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
      toast && toast('Order cancelled successfully', 'success');
    } catch (error) {
      alert('Failed to cancel order. Please try again.');
    }"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
