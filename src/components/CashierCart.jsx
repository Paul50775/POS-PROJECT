function CashierCart({
  saleItems,
  decreaseQuantity,
  increaseQuantity,
  removeItem,
  finalTotal,
}) {
  return (
    <>
      <div className="sale-items">
        {saleItems.length === 0 ? (
          <p>No products added yet.</p>
        ) : (
          saleItems.map((item) => (
            <div key={item.id} className="sale-item">
              <h3 className="sale-product-name">{item.name}</h3>

              <span className="sale-item-price">
                GH₵ {Number(item.price).toFixed(2)}
              </span>

              <div className="quantity-controls">
                <button onClick={() => decreaseQuantity(item.id)}>−</button>
                <span>Qty: {item.quantity}</span>
                <button onClick={() => increaseQuantity(item.id)}>+</button>
              </div>

              <strong className="item-subtotal">
                GH₵ {(item.price * item.quantity).toFixed(2)}
              </strong>

              <button
                className="remove-button"
                onClick={() => removeItem(item.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>

      <div className="cashier-final-total">
        <strong>GH₵ {finalTotal.toFixed(2)}</strong>
      </div>
    </>
  );
}

export default CashierCart;