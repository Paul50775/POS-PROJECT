
import { useState } from "react";

function ProductSection({
  loggedInUser,
  showProductForm,
  setShowProductForm,
  newProduct,
  setNewProduct,
  saveNewProduct,
  barcodeInputRef,
  barcode,
  setBarcode,
  addProduct,
  search,
  setSearch,
  categories,
  selectedCategory,
  setSelectedCategory,
  filteredProducts,
  getExpiryStatus,
  addProductToSale,
  updateProductPrice,
  deleteProduct,
}) {
  const [priceInputs, setPriceInputs] = useState({});
  const [editingPriceId, setEditingPriceId] = useState(null);

  const isAdmin = loggedInUser.role === "Admin";
  const isPricingOffice = loggedInUser.role === "Pricing Office";
  const canViewInventory = isAdmin || isPricingOffice;

  return (
    <>
      <h2>Products</h2>

      {canViewInventory && (
  <button
    type="button"
    onClick={() => setShowProductForm(!showProductForm)}
  >
    {showProductForm ? "Close Product Form" : "Manage Products"}
  </button>
)}

      {canViewInventory && showProductForm && (
        <div className="product-management-form">
          <h3>Add New Product</h3>

          <label>Product Name</label>
          <input
            type="text"
            placeholder="Enter product name"
            value={newProduct.name}
            onChange={(e) =>
              setNewProduct({ ...newProduct, name: e.target.value })
            }
          />

          <label>Barcode</label>
          <input
            type="text"
            placeholder="Enter barcode"
            value={newProduct.barcode}
            onChange={(e) =>
              setNewProduct({ ...newProduct, barcode: e.target.value })
            }
          />

          <label>Selling Price (GH₵)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Enter selling price"
            value={newProduct.price}
            onChange={(e) =>
              setNewProduct({ ...newProduct, price: e.target.value })
            }
          />

          <label>Cost Price (GH₵)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Enter cost price"
            value={newProduct.costPrice}
            onChange={(e) =>
              setNewProduct({ ...newProduct, costPrice: e.target.value })
            }
          />

          <label>Stock Quantity</label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="Enter stock quantity"
            value={newProduct.stock}
            onChange={(e) =>
              setNewProduct({ ...newProduct, stock: e.target.value })
            }
          />

          <label>Category</label>
          <select
            value={newProduct.category}
            onChange={(e) =>
              setNewProduct({ ...newProduct, category: e.target.value })
            }
          >
            <option value="Drinks">Drinks</option>
            <option value="Food">Food</option>
            <option value="Bakery">Bakery</option>
            <option value="Snacks">Snacks</option>
          </select>

          <label>Expiry Date</label>
          <input
            type="date"
            value={newProduct.expiryDate}
            onChange={(e) =>
              setNewProduct({ ...newProduct, expiryDate: e.target.value })
            }
          />

          <label>Supplier Name</label>
          <input
            type="text"
            placeholder="Enter supplier name"
            value={newProduct.supplierName}
            onChange={(e) =>
              setNewProduct({ ...newProduct, supplierName: e.target.value })
            }
          />

          <label>Supplier Phone</label>
          <input
            type="tel"
            placeholder="Enter supplier phone"
            value={newProduct.supplierPhone}
            onChange={(e) =>
              setNewProduct({ ...newProduct, supplierPhone: e.target.value })
            }
          />

          <label>Supplier Email</label>
          <input
            type="email"
            placeholder="Enter supplier email"
            value={newProduct.supplierEmail}
            onChange={(e) =>
              setNewProduct({ ...newProduct, supplierEmail: e.target.value })
            }
          />

          <button type="button" onClick={saveNewProduct}>
            Save Product
          </button>
        </div>
      )}

      {!isPricingOffice && (
        <div className="barcode-box">
          <input
            type="text"
            placeholder="Enter or scan barcode..."
            ref={barcodeInputRef}
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                addProduct();
              }
            }}
          />

          {isAdmin && (
            <button type="button" onClick={addProduct}>
              Add Product
            </button>
          )}
        </div>
      )}

      {canViewInventory && (
        <>
          <div className="search-box">
            <input
              type="text"
              placeholder="Search product by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="categories">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={
                  selectedCategory === category
                    ? "category-button active"
                    : "category-button"
                }
              >
                {category}
              </button>
            ))}
          </div>

          <div className="product-results">
            {filteredProducts
              .filter((product) =>
                product.name.toLowerCase().includes(search.toLowerCase())
              )
              .map((product) => (
                <div key={product.id} className="product-result">
                  <div>
                    <strong>{product.name}</strong>

                    {product.stock <= 5 && (
                      <p className="stock-warning">
                        ⚠️ Low stock: {product.stock} left
                      </p>
                    )}

                    {(product.supplierName ||
                      product.supplierPhone ||
                      product.supplierEmail) && (
                      <div className="supplier-details">
                        <strong>Supplier Details</strong>

                        {product.supplierName && (
                          <p>Supplier: {product.supplierName}</p>
                        )}

                        {product.supplierPhone && (
                          <p>Phone: {product.supplierPhone}</p>
                        )}

                        {product.supplierEmail && (
                          <p>Email: {product.supplierEmail}</p>
                        )}
                      </div>
                    )}

                    {product.expiryDate && (
                      <p
                        className={
                          getExpiryStatus(product.expiryDate) === "Expired"
                            ? "expired-warning"
                            : getExpiryStatus(product.expiryDate).startsWith("Expires")
                              ? "expiry-soon-warning"
                              : ""
                        }
                      >
                        {getExpiryStatus(product.expiryDate) === "Good"
                          ? `Expiry: ${product.expiryDate}`
                          : getExpiryStatus(product.expiryDate)}
                      </p>
                    )}

                    {isPricingOffice ? (
  <div className="price-edit">
    <label>Selling Price (GH₵)</label>

    {editingPriceId === product.id ? (
      <>
        <input
          type="number"
          min="0"
          step="0.01"
          value={priceInputs[product.id] ?? product.price}
          onChange={(e) =>
            setPriceInputs((prev) => ({
              ...prev,
              [product.id]: e.target.value,
            }))
          }
        />

        <button
          type="button"
          onClick={async () => {
            const newPrice = priceInputs[product.id];

            if (
              newPrice === undefined ||
              newPrice === "" ||
              !Number.isFinite(Number(newPrice)) ||
              Number(newPrice) < 0
            ) {
              alert("Enter a valid selling price.");
              return;
            }

            await updateProductPrice(product.id, newPrice);

            setPriceInputs((prev) => {
              const updated = { ...prev };
              delete updated[product.id];
              return updated;
            });

            setEditingPriceId(null);
          }}
        >
          Save Price
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingPriceId(null);
            setPriceInputs((prev) => {
              const updated = { ...prev };
              delete updated[product.id];
              return updated;
            });
          }}
        >
          Cancel
        </button>
      </>
    ) : (
      <>
        <p>GH₵ {Number(product.price).toFixed(2)}</p>

        <button
          type="button"
          onClick={() => setEditingPriceId(product.id)}
        >
          Edit Price
        </button>
      </>
    )}
  </div>
) : (
  <p>GH₵ {Number(product.price).toFixed(2)}</p>
)}

                    <p>Stock: {product.stock}</p>

                    {canViewInventory && (
  <button
    type="button"
    onClick={() => {
      const confirmDelete = window.confirm(
        `Are you sure you want to delete ${product.name}?`
      );

      if (confirmDelete) {
        deleteProduct(product.id);
      }
    }}
    style={{ backgroundColor: "red", color: "white" }}
  >
    Delete Product
  </button>
)}
                  </div>

                  {!isPricingOffice && (
                    <button
                      disabled={
                        product.stock <= 0 ||
                        getExpiryStatus(product.expiryDate) === "Expired"
                      }
                      onClick={() => {
                        addProductToSale(product);
                        setSearch("");
                      }}
                    >
                      {getExpiryStatus(product.expiryDate) === "Expired"
                        ? "Expired"
                        : product.stock <= 0
                          ? "Out of Stock"
                          : "Add"}
                    </button>
                  )}
                </div>
              ))}

            {filteredProducts.length === 0 && (
              <p>No products found.</p>
            )}
          </div>
        </>
      )}
    </>
  );
}

export default ProductSection;
