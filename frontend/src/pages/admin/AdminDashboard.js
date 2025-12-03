// ✅ src/pages/admin/AdminDashboard.js
import React, { useEffect, useState } from 'react';
import './AdminDashboard.css';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { Line, Pie, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import dayjs from 'dayjs';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const notificationIcons = {
  order: '🛒',
  stock: '⚠️',
  user: '👤',
  system: '🔔',
};

const notifications = [
  { id: 1, type: 'order', message: 'Order ORD-1006 failed payment.', time: '2 min ago' },
  { id: 2, type: 'stock', message: 'Product "Wireless Headphones" is low on stock.', time: '10 min ago' },
  { id: 3, type: 'user', message: 'New user registered: John Doe.', time: '30 min ago' },
  { id: 4, type: 'system', message: 'Scheduled maintenance tonight at 11:00 PM.', time: '1 hr ago' },
];

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [period, setPeriod] = useState('day'); // 'day', 'week', 'month', 'year'
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [productImages, setProductImages] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');
  const [product, setProduct] = useState('');
  const [status, setStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [categories, setCategories] = useState([]);
  const [productProfits, setProductProfits] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch sales overview with all filters
        const params = {
          period,
          ...(startDate && { startDate }),
          ...(endDate && { endDate }),
          ...(category && { category }),
          ...(product && { product }),
          ...(status && { status }),
          ...(paymentMethod && { paymentMethod }),
        };
        const overviewRes = await api.get('/orders/sales-overview', { params });
        setOverview(overviewRes.data);
        const [productsRes, ordersRes, usersRes, notificationsRes, categoriesRes] = await Promise.all([
          api.get('/products'),
          api.get('/orders'),
          api.get('/users'),
          api.get('/users/notifications/admin'),
          api.get('/categories'),
        ]);
        setProducts(productsRes.data);
        setOrders(ordersRes.data);
        setUsers(usersRes.data);
        setNotifications(notificationsRes.data);
        setCategories(categoriesRes.data);
        // Fetch images for top products
        const top = productsRes.data.slice(0, 10); // fetch for all, or just top N
        const images = {};
        await Promise.all(top.map(async (p) => {
          if (p.image) {
            images[p._id] = p.image.startsWith('http') ? p.image : `http://localhost:5000${p.image}`;
          } else {
            try {
              const res = await fetch(`http://localhost:5000/api/products/${p._id}/image`);
              if (res.ok) {
                const blob = await res.blob();
                images[p._id] = URL.createObjectURL(blob);
              } else {
                images[p._id] = 'https://via.placeholder.com/60';
              }
            } catch {
              images[p._id] = 'https://via.placeholder.com/60';
            }
          }
        }));
        setProductImages(images);
        const profitRes = await api.get('/products/profit');
        setProductProfits(profitRes.data);
      } catch (err) {
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    // Cleanup blob URLs on unmount
    return () => {
      Object.values(productImages).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [period, startDate, endDate, category, product, status, paymentMethod]);

  // Compute stats
  const totalSales = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const stats = [
    { label: 'Total Sales', value: `$${totalSales.toLocaleString()}`, icon: '💰' },
    { label: 'Orders', value: orders.length, icon: '🛒' },
    { label: 'Users', value: users.length, icon: '👤' },
    { label: 'Products', value: products.length, icon: '📦' },
  ];

  // Sales chart data (group by month)
  const salesByMonth = {};
  orders.forEach((order) => {
    const date = new Date(order.createdAt);
    const month = date.toLocaleString('default', { month: 'short' });
    salesByMonth[month] = (salesByMonth[month] || 0) + (order.total || 0);
  });
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const salesData = months.map((m) => ({ month: m, sales: salesByMonth[m] || 0 }));

  // Chart.js data and options
  const chartData = {
    labels: salesData.map((d) => d.month),
    datasets: [
      {
        label: 'Sales',
        data: salesData.map((d) => d.sales),
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
        tension: 0.4,
      },
    ],
  };
  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false },
    },
  };

  // Recent orders (show 5 most recent)
  const recentOrders = orders.slice(0, 5).map((order) => ({
    id: order._id || order.id,
    customer: order.user?.name || order.user?.email || 'N/A',
    date: order.createdAt ? order.createdAt.slice(0, 10) : '',
    total: order.total || 0,
    status: order.status || 'Pending',
  }));

  // Top products by sales (count in orders)
  const productSales = {};
  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      productSales[item.product] = (productSales[item.product] || 0) + item.quantity;
    });
  });
  const topProducts = products
    .map((p) => ({
      id: p._id,
      name: p.name,
      image: productImages[p._id] || 'https://via.placeholder.com/60',
      sales: productSales[p._id] || 0,
      price: p.price,
    }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);

  // Filtered products for product dropdown
  const filteredProducts = category ? products.filter(p => p.category === category || p.category?._id === category) : products;

  // Prepare analytics data
  const avgOrderValue = overview?.avgOrderValue || 0;
  const topCustomer = overview?.topCustomer;
  const salesGrowthRate = overview?.salesGrowthRate || 0;
  const topCategories = overview?.topCategories || [];
  const statusBreakdown = overview?.statusBreakdown || [];

  // Top categories chart data
  const topCategoriesChart = {
    labels: topCategories.map(c => c.category),
    datasets: [
      {
        label: 'Sales by Category',
        data: topCategories.map(c => c.total),
        backgroundColor: ['#1976d2', '#43a047', '#fbc02d', '#d32f2f', '#7b1fa2'],
      },
    ],
  };
  // Order status breakdown chart data
  const statusBreakdownChart = {
    labels: statusBreakdown.map(s => s._id),
    datasets: [
      {
        label: 'Orders',
        data: statusBreakdown.map(s => s.count),
        backgroundColor: ['#43a047', '#fbc02d', '#d32f2f', '#1976d2'],
      },
    ],
  };

  // Prepare advanced analytics data
  const repeatCustomerRate = overview?.repeatCustomerRate || 0;
  const newCustomers = overview?.newCustomers || 0;
  const returningCustomers = overview?.returningCustomers || 0;
  const avgItemsPerOrder = overview?.avgItemsPerOrder || 0;
  const mostPopularProduct = overview?.mostPopularProduct;
  const leastPopularProduct = overview?.leastPopularProduct;
  const revenueByPayment = overview?.revenueByPayment || [];
  const revenueByDayOfWeek = overview?.revenueByDayOfWeek || [];
  const avgFulfillmentTime = overview?.avgFulfillmentTime || 0;
  const clv = overview?.clv || [];
  const refundReturnRate = overview?.refundReturnRate || 0;

  // Helper for fulfillment time (ms to hours/mins)
  function formatDuration(ms) {
    if (!ms || ms < 0) return 'N/A';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return `${h}h ${m}m`;
  }

  // Helper for day of week
  const daysOfWeek = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  // SALES OVERVIEW UI
  // Show loading or error if needed
  if (loading) return <div>Loading...</div>;
  if (error) return <div style={{color: 'red'}}>{error}</div>;

  // Prepare sales by period chart data
  const salesByPeriodLabels = overview?.salesByPeriod?.map(d => d._id) || overview?.salesByDay?.map(d => d._id) || [];
  const salesByPeriodData = overview?.salesByPeriod?.map(d => d.total) || overview?.salesByDay?.map(d => d.total) || [];
  const salesByPeriodChart = {
    labels: salesByPeriodLabels,
    datasets: [
      {
        label: `Sales (${period})`,
        data: salesByPeriodData,
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
        tension: 0.4,
      },
    ],
  };

  return (
    <div className="main-content">
      <div className="admin-dashboard-root" style={{padding: '2.5rem 0', minHeight: '100vh'}}>
        {/* NOTIFICATIONS SECTION - at top */}
        <div className="dashboard-notifications-section">
          <h3>Notifications</h3>
          <ul className="dashboard-notifications-list">
            {notifications.length === 0 ? (
              <li className="dashboard-notification-empty">No notifications.</li>
            ) : (showAllNotifications ? notifications : notifications.slice(0, 3)).map((notif) => (
              <li className={`dashboard-notification dashboard-notification-${notif.type || 'system'}`} key={notif._id || notif.id}>
                <span className="dashboard-notification-icon">{notificationIcons[notif.type] || notificationIcons['system']}</span>
                <span className="dashboard-notification-message">{notif.message}</span>
                <span className="dashboard-notification-time">{notif.createdAt ? timeAgo(notif.createdAt) : ''}</span>
              </li>
            ))}
          </ul>
          {notifications.length > 3 && (
            <button
              onClick={() => setShowAllNotifications(v => !v)}
              className="dashboard-quick-link-btn"
              style={{marginTop: 8, fontWeight: 600, fontSize: '1rem'}}
            >
              {showAllNotifications ? 'Show Less' : 'Show All Notifications'}
            </button>
          )}
        </div>
        {/* FILTERS SECTION */}
        <div className="dashboard-filters-row">
          <div>
            <label>Period:</label>
            <select value={period} onChange={e => setPeriod(e.target.value)}>
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </div>
          <div>
            <label>Start Date:</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label>End Date:</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div>
            <label>Category:</label>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All</option>
              {categories?.map(cat => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Product:</label>
            <select value={product} onChange={e => setProduct(e.target.value)}>
              <option value="">All</option>
              {filteredProducts.map(p => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Status:</label>
            <select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All</option>
              <option value="Delivered">Delivered</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <label>Payment:</label>
            <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
              <option value="">All</option>
              <option value="Credit Card">Credit Card</option>
              <option value="PayPal">PayPal</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
            </select>
          </div>
        </div>
        {/* QUICK ACTIONS */}
        <div className="dashboard-quick-actions-row">
          <div className="dashboard-quick-links">
            <Link to="/admin/users" className="dashboard-quick-link-btn">User Management</Link>
            <Link to="/admin/products" className="dashboard-quick-link-btn">Product Management</Link>
          </div>
          <div className="dashboard-quick-actions">
            <Link to="/admin/categories" className="dashboard-quick-action-btn">Manage Categories</Link>
          </div>
        </div>
        {/* SALES OVERVIEW SECTION */}
        <div className="dashboard-sales-overview">
          <h2>Sales Overview</h2>
          <div className="dashboard-sales-cards">
            <div className="dashboard-sales-card" title="Total revenue from delivered orders in the selected period."><div className="dashboard-sales-label">Total Sales</div><div className="dashboard-sales-value">${overview?.totalSales?.toLocaleString() || 0}</div></div>
            <div className="dashboard-sales-card" title="Number of delivered orders in the selected period."><div className="dashboard-sales-label">Orders</div><div className="dashboard-sales-value">{overview?.orderCount || 0}</div></div>
            <div className="dashboard-sales-card" title="Total quantity of products sold in the selected period."><div className="dashboard-sales-label">Products Sold</div><div className="dashboard-sales-value">{overview?.productsSold || 0}</div></div>
          </div>
          <div className="dashboard-sales-chart">
            <Line data={salesByPeriodChart} options={{responsive:true, plugins:{legend:{display:false}}, backgroundColor: 'transparent'}} height={80} />
          </div>
        </div>
        {/* ANALYTICS CARDS */}
        <div className="dashboard-analytics-row" style={{flexWrap:'wrap'}}>
          <div className="dashboard-analytics-card" title="Average value of delivered orders.">
            <div className="dashboard-analytics-label">Avg. Order Value</div>
            <div className="dashboard-analytics-value">${avgOrderValue.toLocaleString(undefined, {maximumFractionDigits:2})}</div>
          </div>
          <div className="dashboard-analytics-card" title="Top customer by total spend.">
            <div className="dashboard-analytics-label">Top Customer</div>
            <div className="dashboard-analytics-value">{topCustomer ? `${topCustomer.name} ($${topCustomer.total.toLocaleString(undefined, {maximumFractionDigits:2})}, ${topCustomer.orders} orders)` : 'N/A'}</div>
          </div>
          <div className="dashboard-analytics-card" title="Sales growth rate compared to previous period.">
            <div className="dashboard-analytics-label">Sales Growth Rate</div>
            <div className="dashboard-analytics-value" style={{color: salesGrowthRate > 0 ? '#43a047' : (salesGrowthRate < 0 ? '#d32f2f' : '#888')}}>
              {salesGrowthRate > 0 ? '+' : ''}{salesGrowthRate.toFixed(2)}%
            </div>
          </div>
          <div className="dashboard-analytics-card" title="Repeat customer rate.">
            <div className="dashboard-analytics-label">Repeat Customer Rate</div>
            <div className="dashboard-analytics-value">{repeatCustomerRate.toFixed(1)}%</div>
          </div>
          <div className="dashboard-analytics-card" title="Number of new customers.">
            <div className="dashboard-analytics-label">New Customers</div>
            <div className="dashboard-analytics-value">{newCustomers}</div>
          </div>
          <div className="dashboard-analytics-card" title="Number of returning customers.">
            <div className="dashboard-analytics-label">Returning Customers</div>
            <div className="dashboard-analytics-value">{returningCustomers}</div>
          </div>
          <div className="dashboard-analytics-card" title="Average items per order.">
            <div className="dashboard-analytics-label">Avg. Items/Order</div>
            <div className="dashboard-analytics-value">{avgItemsPerOrder.toFixed(2)}</div>
          </div>
          <div className="dashboard-analytics-card" title="Most popular product.">
            <div className="dashboard-analytics-label">Most Popular Product</div>
            <div className="dashboard-analytics-value">{mostPopularProduct ? `${mostPopularProduct.name} (${mostPopularProduct.totalSold})` : 'N/A'}</div>
          </div>
          <div className="dashboard-analytics-card" title="Least popular product.">
            <div className="dashboard-analytics-label">Least Popular Product</div>
            <div className="dashboard-analytics-value">{leastPopularProduct ? `${leastPopularProduct.name} (${leastPopularProduct.totalSold})` : 'N/A'}</div>
          </div>
          <div className="dashboard-analytics-card" title="Average order fulfillment time.">
            <div className="dashboard-analytics-label">Avg. Fulfillment Time</div>
            <div className="dashboard-analytics-value">{formatDuration(avgFulfillmentTime)}</div>
          </div>
          <div className="dashboard-analytics-card" title="Refund/return rate.">
            <div className="dashboard-analytics-label">Refund/Return Rate</div>
            <div className="dashboard-analytics-value">{refundReturnRate.toFixed(1)}%</div>
          </div>
        </div>
        {/* ANALYTICS CHARTS */}
        <div className="dashboard-analytics-charts-row" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 32 }}>
          <div className="dashboard-analytics-chart" style={{ width: 400, height: 280, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h4 style={{ marginBottom: 8 }}>Top Categories</h4>
            <div style={{ width: 380, height: 220 }}>
              <Bar data={topCategoriesChart} options={{responsive:true, plugins:{legend:{display:false}}, backgroundColor: 'transparent'}} height={160} />
            </div>
          </div>
          <div className="dashboard-analytics-chart" style={{ width: 400, height: 280, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h4 style={{ marginBottom: 8 }}>Order Status Breakdown</h4>
            <div style={{ width: 380, height: 220 }}>
              <Pie data={statusBreakdownChart} options={{responsive:true, plugins:{legend:{position:'bottom'}}, backgroundColor: 'transparent'}} height={160} />
            </div>
          </div>
        </div>
        {/* Revenue by payment method cards */}
        <div className="dashboard-analytics-row" style={{flexWrap:'wrap'}}>
          {revenueByPayment.map((r) => (
            <div className="dashboard-analytics-card" key={r._id} title={`Revenue from ${r._id}`}>
              <div className="dashboard-analytics-label">Revenue: {r._id}</div>
              <div className="dashboard-analytics-value">${r.total.toLocaleString(undefined, {maximumFractionDigits:2})}</div>
            </div>
          ))}
        </div>
        {/* Revenue by day of week cards */}
        <div className="dashboard-analytics-row" style={{flexWrap:'wrap'}}>
          {revenueByDayOfWeek.map((r) => (
            <div className="dashboard-analytics-card" key={r._id} title={`Revenue on ${daysOfWeek[r._id-1]}`}>
              <div className="dashboard-analytics-label">{daysOfWeek[r._id-1]}</div>
              <div className="dashboard-analytics-value">${r.total.toLocaleString(undefined, {maximumFractionDigits:2})}</div>
            </div>
          ))}
        </div>
        {/* Top 5 CLV cards */}
        <div className="dashboard-analytics-row" style={{flexWrap:'wrap'}}>
          {clv.map((c, i) => (
            <div className="dashboard-analytics-card" key={i} title={`Customer Lifetime Value #${i+1}`}>
              <div className="dashboard-analytics-label">Top CLV #{i+1}</div>
              <div className="dashboard-analytics-value">{c.name} (${c.total.toLocaleString(undefined, {maximumFractionDigits:2})})</div>
            </div>
          ))}
        </div>
        {/* Stats cards */}
        <div className="dashboard-analytics-row" style={{flexWrap:'wrap'}}>
          {stats.map((stat) => (
            <div className="dashboard-stat-card" key={stat.label} title={stat.label}>
              <div className="dashboard-stat-icon">{stat.icon}</div>
              <div className="dashboard-stat-value">{stat.value}</div>
              <div className="dashboard-stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
        {/* Top products */}
        <div style={{marginTop: 32}}>
          <h3>Top Selling Products</h3>
          <div className="dashboard-top-products-list">
            {topProducts.map((product) => (
              <div className="dashboard-top-product-card" key={product.id} title={product.name}>
                <img src={product.image} alt={product.name} className="dashboard-top-product-img" />
                <div className="dashboard-top-product-info">
                  <div className="dashboard-top-product-name">{product.name}</div>
                  <div className="dashboard-top-product-meta">
                    <span className="dashboard-top-product-sales">{product.sales} sales</span>
                    <span className="dashboard-top-product-price">${product.price.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Add a section to display product profit analytics */}
        <div style={{marginTop: 32}}>
          <h3>Product Profit Analytics</h3>
          <table className="product-table">
            <thead>
              <tr>
                <th>Name</th>
                <th style={{textAlign:'right'}}>Cost</th>
                <th style={{textAlign:'right'}}>Price</th>
                <th style={{textAlign:'right'}}>Total Bought</th>
                <th style={{textAlign:'right'}}>Profit</th>
              </tr>
            </thead>
            <tbody>
              {productProfits.map(p => (
                <tr key={p._id}>
                  <td>{p.name}</td>
                  <td style={{textAlign:'right'}}>{p.cost}</td>
                  <td style={{textAlign:'right'}}>{p.price}</td>
                  <td style={{textAlign:'right'}}>{p.totalBought}</td>
                  <td style={{textAlign:'right', color: p.profit >= 0 ? '#2e7d32' : '#d32f2f'}}>{p.profit}</td>
                </tr>
              ))}
              {productProfits.length === 0 && (
                <tr><td colSpan={5} className="dashboard-notification-empty">No data</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;

function timeAgo(date) {
  const now = new Date();
  const then = new Date(date);
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return `${diff} sec ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return then.toLocaleString();
}