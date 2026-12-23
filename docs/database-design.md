# OrderFlow Database Design

## Tables (10)

1. **Users:** `id`, `name`, `email` (unique), `password` (bcrypt), `role` (`admin`|`buyer`|`manager`), `phone`, `companyName`, `address`, `isActive`
2. **Categories:** `id`, `name` (unique), `description`, `isActive`
3. **Products:** `id`, `name`, `SKU` (unique), `description`, `price`, `stock`, `lowStockThreshold`, `image`, `categoryId` (FK), `isActive`
4. **Carts:** `id`, `buyerId` (FK, unique)
5. **CartItems:** `id`, `cartId` (FK), `productId` (FK), `quantity` (unique `(cartId, productId)`)
6. **Orders:** `id`, `orderNumber` (unique), `buyerId` (FK), `status`, `subtotal`, `totalAmount`, `shippingAddress`, `notes`
7. **OrderItems:** `id`, `orderId` (FK), `productId` (FK), `productName`, `SKU`, `unitPrice`, `quantity`, `lineTotal`
8. **StockMovements:** `id`, `productId` (FK), `userId` (FK), `movementType`, `quantity`, `previousStock`, `newStock`, `referenceType`, `referenceId`, `reason`
9. **Invoices:** `id`, `invoiceNumber` (unique), `orderId` (FK, unique), `buyerId` (FK), `subtotal`, `totalAmount`, `invoiceDate`, `pdfPath`
10. **ActivityLogs:** `id`, `userId` (FK), `action`, `entityType`, `entityId`, `description`, `ipAddress`
