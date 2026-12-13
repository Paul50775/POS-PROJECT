import { API_URL } from "../api";

function PaymentSection({
  cashierName,
  setCashierName,
  customerName,
  setCustomerName,
  paymentMethod,
  setPaymentMethod,
  setAmountPaid,
  total,
  discount,
  setDiscount,
  finalTotal,
  amountPaid,
  change,
  saleCompleted,
  saleItems,
  receiptNumber,
setReceiptNumber,
  inventory,
  cashierId,
  setSaleDate,
  setSalesHistory,
  setInventory,
  setSaleCompleted,
  setShowReceipt,
}) {
  const completeSale = async () => {
    if (saleCompleted) {
      alert("This sale has already been completed.");
      return;
    }

    if (saleItems.length === 0) {
      alert("Please add a product first.");
      return;
    }

    if (Number(amountPaid) < finalTotal) {
      alert("Amount paid is not enough.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/sales`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receiptNumber,
          cashierId,
          customerName: customerName || "Walk-in Customer",
          paymentMethod,
          discount: Number(discount) || 0,
          amountPaid: Number(amountPaid),
          items: saleItems.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Failed to complete sale.");
        return;
      }

      const serverReceiptNumber = data.sale.receipt_number;

setReceiptNumber(serverReceiptNumber);

      const saleDateValue = new Date().toLocaleString();

      setSaleDate(saleDateValue);

      setSalesHistory((history) => [
        ...history,
        {
          receiptNumber: serverReceiptNumber,
          date: saleDateValue,
          cashier: cashierName,
          customer: customerName || "Walk-in Customer",
          items: saleItems.map((item) => ({
            ...item,
            costPrice:
              inventory.find((product) => product.id === item.id)
                ?.costPrice ?? item.costPrice ?? 0,
          })),
          total: finalTotal,
          paymentMethod,
          discount: Number(discount) || 0,
        },
      ]);

      // Refresh inventory from the database
      const productsResponse = await fetch(
        `${API_URL}/api/products`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const productsData = await productsResponse.json();

      if (productsResponse.ok) {
        setInventory(
          productsData.map((product) => ({
            ...product,
            price: Number(product.price),
            costPrice: Number(product.cost_price),
            stock: Number(product.stock),
            expiryDate: product.expiry_date,
            supplierName: product.supplier_name,
            supplierPhone: product.supplier_phone,
            supplierEmail: product.supplier_email,
          }))
        );
      }

      setSaleCompleted(true);
      setShowReceipt(true);

      alert("Sale completed and saved successfully!");
    } catch (error) {
      console.error("Sale error:", error);
      alert("Could not connect to the server.");
    }
  };

  return (
    <section className="payment-section">
      <h2>Payment</h2>

      <div className="cashier-section">
        <label>Cashier Name</label>
        <input
          type="text"
          placeholder="Enter cashier name"
          value={cashierName}
          onChange={(e) => setCashierName(e.target.value)}
        />
      </div>

      <div className="cashier-section">
        <label>Customer Name</label>
        <input
          type="text"
          placeholder="Enter customer name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
        />
      </div>

      <div className="payment-methods">
        <h3>Payment Method</h3>

        <div className="payment-buttons">
          {["Cash", "Card", "Mobile Money"].map((method) => (
            <button
              key={method}
              type="button"
              className={
                paymentMethod === method
                  ? "payment-method active"
                  : "payment-method"
              }
              onClick={() => {
                setPaymentMethod(method);
                setAmountPaid(
                  method !== "Cash" ? finalTotal.toFixed(2) : ""
                );
              }}
            >
              {method}
            </button>
          ))}
        </div>
      </div>

      <div className="total">
        <span>Total:</span>
        <strong>GH₵ {total.toFixed(2)}</strong>
      </div>

      <div className="discount-section">
        <label>Discount</label>
        <input
          type="number"
          placeholder="Enter discount amount"
          value={discount}
          onChange={(e) => setDiscount(e.target.value)}
        />
      </div>

      <div className="total">
        <span>Final Total:</span>
        <strong>GH₵ {finalTotal.toFixed(2)}</strong>
      </div>

      <label>Amount Paid</label>

      <input
        type="number"
        className="amount-paid-input"
        placeholder="Enter amount paid"
        value={amountPaid}
        onChange={(e) => setAmountPaid(e.target.value)}
      />

      <div className="change">
  <span>Change to Give:</span>
  <strong>
    GH₵ {change > 0 ? change.toFixed(2) : "0.00"}
  </strong>
</div>

{Number(amountPaid || 0) < finalTotal && (
  <div className="change">
    <span>Amount Still Owed:</span>
    <strong style={{ color: "red" }}>
      -GH₵ {(finalTotal - Number(amountPaid || 0)).toFixed(2)}
    </strong>
  </div>
)}

      <button
        className="complete-button"
        disabled={saleCompleted}
        onClick={completeSale}
      >
        Complete Sale
      </button>
    </section>
  );
}

export default PaymentSection;