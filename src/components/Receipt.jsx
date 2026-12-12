
function Receipt({
  cashierName,
  customerName,
  saleDate,
  receiptNumber,
  paymentMethod,
  saleItems,
  total,
  amountPaid,
  change,
  discountAmount,
  finalTotal,
  startNewSale,
}) {
  return (
    <div className="receipt-container">
      <div className="receipt">
        <h2>EXCELLENT MALL</h2>
        <p className="receipt-subtitle">Sales Receipt</p>
        <p>Thank you for shopping with us!</p>
        <p>Cashier: {cashierName || "Not provided"}</p>
        <p>Customer: {customerName || "Walk-in Customer"}</p>
        <p>Date: {saleDate}</p>
        <p>Receipt No: {receiptNumber}</p>
        <p>Payment Method: {paymentMethod}</p>

        <hr />

        {saleItems.map((item) => (
          <div key={item.id} className="receipt-item">
            <div>
              <strong>{item.name}</strong>
              <p>
                {item.quantity} × GH₵ {Number(item.price).toFixed(2)}
              </p>
            </div>

            <strong>
              GH₵ {(item.price * item.quantity).toFixed(2)}
            </strong>
          </div>
        ))}

        <hr />

        <div className="receipt-total">
          <span>Subtotal</span>
          <strong>GH₵ {total.toFixed(2)}</strong>
        </div>

        <div className="receipt-total">
          <span>Amount Paid</span>
          <strong>GH₵ {Number(amountPaid).toFixed(2)}</strong>
        </div>

        <div className="receipt-total">
          <span>Change</span>
          <strong>GH₵ {change.toFixed(2)}</strong>
        </div>

        <div className="receipt-total">
          <span>Discount</span>
          <strong>GH₵ {discountAmount.toFixed(2)}</strong>
        </div>

        <div className="receipt-total receipt-final-total">
          <span>FINAL TOTAL</span>
          <strong>GH₵ {finalTotal.toFixed(2)}</strong>
        </div>

        <hr />

        <p className="receipt-footer">
          Thank you for shopping at EXCELLENT MALL!
        </p>
        <p className="receipt-footer">
          We look forward to seeing you again.
        </p>

        <button
          className="print-button"
          onClick={() => window.print()}
        >
          Print Receipt
        </button>

        <button
          className="close-receipt"
          onClick={startNewSale}
        >
          New Sale
        </button>
      </div>
    </div>
  );
}

export default Receipt;
