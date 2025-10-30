const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    // Get counts for all models
    const [totalOrders, totalProducts, totalCustomers] = await Promise.all([
      Order.countDocuments(),
      Product.countDocuments(),
      User.countDocuments({ isAdmin: { $ne: true } }) // Count only customers, not admins
    ]);
    
    // Calculate total revenue from all orders (not just delivered)
    const allOrders = await Order.find({});
    const totalRevenue = allOrders.reduce((sum, order) => sum + order.total, 0);
    
    res.json({
      totalRevenue,
      totalOrders,
      totalProducts,
      totalCustomers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get sales data for chart
const getSalesData = async (req, res) => {
  try {
    // Get orders from last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const orders = await Order.find({
      createdAt: { $gte: sixMonthsAgo }
    }).select('createdAt total status');
    
    // Group by month
    const monthlyData = {};
    
    orders.forEach(order => {
      const month = order.createdAt.toLocaleString('default', { month: 'short' });
      if (!monthlyData[month]) {
        monthlyData[month] = { sales: 0, orders: 0 };
      }
      monthlyData[month].sales += order.total;
      monthlyData[month].orders += 1;
    });
    
    // Convert to array format for chart
    const result = Object.entries(monthlyData).map(([name, data]) => ({
      name,
      sales: data.sales,
      orders: data.orders
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get product distribution data
const getProductData = async (req, res) => {
  try {
    // Get products that have been ordered
    const orderedProducts = await Order.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', totalSold: { $sum: '$items.quantity' } } }
    ]);
    
    // Get product details for ordered products
    const productIds = orderedProducts.map(item => item._id);
    const products = await Product.find({ _id: { $in: productIds } }).select('title category');
    
    // Create a map of product details
    const productMap = {};
    products.forEach(product => {
      productMap[product._id] = {
        title: product.title,
        category: product.category || 'Uncategorized'
      };
    });
    
    // Group by category and calculate total sold
    const categoryCount = {};
    
    orderedProducts.forEach(item => {
      const product = productMap[item._id];
      if (product) {
        const category = product.category;
        if (!categoryCount[category]) {
          categoryCount[category] = 0;
        }
        categoryCount[category] += item.totalSold;
      }
    });
    
    // Convert to array format for chart
    const result = Object.entries(categoryCount).map(([name, value]) => ({
      name,
      value
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get recent orders
const getRecentOrders = async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const orders = await Order.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(Number(limit));
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getSalesData,
  getProductData,
  getRecentOrders
};