function Dashboard({
  loggedInUser,
  salesHistory,
  expiredProductsCount,
  expiringSoonCount,
  todaysRevenue,
  todaysTransactionCount,
  todaysSales,
  bestSellingProducts,
  inventory,
}) {
  return (
    <>
      
    <div className="dashboard-heading">
      <div>
        <h2>Admin Dashboard</h2>
        <p>Monitor your store's sales, revenue and inventory.</p>
      </div>
    </div>

    <div className="dashboard">
  <div className="dashboard-card">
    <h3>Total Sales</h3>
    <strong>{salesHistory.length}</strong>
  </div>

  <div className="dashboard-card">
    <h3>Total Revenue</h3>
    <strong>
      GH₵{" "}
      {salesHistory
        .reduce((sum, sale) => sum + sale.total, 0)
        .toFixed(2)}
    </strong>
  </div>

  <div className="dashboard-card expired-summary">
  <h3>Expired Products</h3>
  <strong>{expiredProductsCount}</strong>
</div>

<div className="dashboard-card expiring-summary">
  <h3>Expiring Soon</h3>
  <strong>{expiringSoonCount}</strong>
</div>

  <div className="dashboard-card today-revenue-card">
  <h3>Today's Revenue</h3>
  <strong>GH₵ {todaysRevenue.toFixed(2)}</strong>
</div>

<div className="dashboard-card">
  <h3>Today's Sales</h3>
  <strong>{todaysTransactionCount}</strong>
</div>

<div className="dashboard-card">
  <h3>Today's Items Sold</h3>
  <strong>
  {todaysSales.reduce(
    (total, sale) =>
      total +
      (sale.items || []).reduce(
        (sum, item) => sum + (item.quantity || 0),
        0
      ),
    0
  )}
</strong>
</div>

<div className="dashboard-card best-selling-card">
  <h3>Top 5 Best-Selling Products</h3>

  {bestSellingProducts.length === 0 ? (
    <p>No sales yet.</p>
  ) : (
    <ol className="best-selling-list">
      {bestSellingProducts.map((product, index) => (
        <li key={product.id}>
          <span>
            {index + 1}. {product.name}
          </span>
          <strong>{product.quantity} sold</strong>
        </li>
      ))}
    </ol>
  )}
</div>


{loggedInUser.role === "Admin" && (
  <>
    <div className="dashboard-card">
  <h3>Today's Profit</h3>
  <strong>
    GH₵{" "}
    {salesHistory
      .filter(
        (sale) =>
          new Date(sale.date).toDateString() ===
          new Date().toDateString()
      )
      .reduce((totalProfit, sale) => {
        const grossProfit = sale.items.reduce(
          (itemProfit, item) =>
            itemProfit +
            ((item.price - (item.costPrice || 0)) *
              item.quantity),
          0
        );

        return totalProfit + grossProfit - (sale.discount || 0);
      }, 0)
      .toFixed(2)}
  </strong>
</div>

<div className="dashboard-card">
  <h3>Total Profit</h3>
  <strong>
    GH₵{" "}
    {salesHistory
      .reduce((totalProfit, sale) => {
        const grossProfit = sale.items.reduce(
          (itemProfit, item) =>
            itemProfit +
            ((item.price - (item.costPrice || 0)) *
              item.quantity),
          0
        );

        return totalProfit + grossProfit - (sale.discount || 0);
      }, 0)
      .toFixed(2)}
  </strong>
</div>
  </>
)}



<div className="dashboard-card">
  <h3>Profit Margin</h3>
  <strong>
    {(() => {
      const revenue = salesHistory.reduce(
        (sum, sale) => sum + (sale.total || 0),
        0
      );

      const profit = salesHistory.reduce(
        (totalProfit, sale) =>
          totalProfit +
          (sale.items || []).reduce(
            (itemProfit, item) =>
              itemProfit +
              ((item.price || 0) -
                (item.costPrice || 0)) *
                (item.quantity || 0),
            0
          ),
        0
      );

      return revenue > 0
        ? ((profit / revenue) * 100).toFixed(1) + "%"
        : "0.0%";
    })()}
  </strong>
</div>


  <div className="dashboard-card">
    <h3>Total Units in Stock</h3>
    <strong>
      {inventory.reduce((sum, product) => sum + product.stock, 0)}
    </strong>
  </div>

  
<div className="dashboard-card">
  <h3>Items Sold</h3>
  <strong>
    {salesHistory.reduce(
      (sum, sale) =>
        sum +
        (sale.items || []).reduce(
          (itemTotal, item) =>
            itemTotal + (item.quantity || 0),
          0
        ),
      0
    )}
  </strong>
</div>


    <div className="dashboard-card">
    <h3>Low Stock</h3>
    <strong>
      {inventory.filter((product) => product.stock <= 5).length}
    </strong>
  </div>
</div>
    </>
  );
}

export default Dashboard;