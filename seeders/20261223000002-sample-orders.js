'use strict';

const sampleOrders = require('../tests/sampleData');

module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS count FROM OrderItems oi JOIN Orders o ON oi.orderId = o.id WHERE o.orderNumber LIKE 'ORD-2026-900%'"
    );
    if (existing[0].count > 0) return;
    await queryInterface.sequelize.query("DELETE FROM Orders WHERE orderNumber LIKE 'ORD-2026-900%'");

    const now = new Date();
    const [users] = await queryInterface.sequelize.query('SELECT id, email FROM Users');
    const userMap = Object.fromEntries(users.map((u) => [u.email, u.id]));

    const [products] = await queryInterface.sequelize.query('SELECT id, SKU, name, price FROM Products');
    const prodMap = Object.fromEntries(products.map((p) => [p.SKU, p]));

    for (const item of sampleOrders) {
      const buyerId = userMap[item.buyerEmail];
      if (!buyerId) continue;

      let totalAmount = 0;
      const lineItems = [];
      for (const li of item.items) {
        const prod = prodMap[li.sku];
        if (!prod) continue;
        const unitPrice = Number(prod.price);
        const subtotal = Number((unitPrice * li.quantity).toFixed(2));
        totalAmount += subtotal;
        lineItems.push({ prod, quantity: li.quantity, unitPrice, subtotal });
      }
      if (lineItems.length === 0) continue;

      await queryInterface.bulkInsert('Orders', [
        {
          orderNumber: item.orderNumber,
          buyerId,
          status: item.status,
          subtotal: Number(totalAmount.toFixed(2)),
          totalAmount: Number(totalAmount.toFixed(2)),
          shippingAddress: item.shippingAddress,
          notes: item.notes,
          createdAt: now,
          updatedAt: now,
        },
      ]);

      const [inserted] = await queryInterface.sequelize.query(
        'SELECT id FROM Orders WHERE orderNumber = :onum',
        { replacements: { onum: item.orderNumber } }
      );
      const orderId = inserted[0].id;

      await queryInterface.bulkInsert(
        'OrderItems',
        lineItems.map((li) => ({
          orderId,
          productId: li.prod.id,
          productName: li.prod.name,
          SKU: li.prod.SKU,
          unitPrice: li.unitPrice,
          quantity: li.quantity,
          lineTotal: li.subtotal,
          createdAt: now,
          updatedAt: now,
        }))
      );

      await queryInterface.bulkInsert('Invoices', [
        {
          invoiceNumber: `INV-${item.orderNumber}`,
          orderId,
          buyerId,
          subtotal: Number(totalAmount.toFixed(2)),
          totalAmount: Number(totalAmount.toFixed(2)),
          invoiceDate: now,
          createdAt: now,
          updatedAt: now,
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("DELETE FROM Orders WHERE orderNumber LIKE 'ORD-2026-900%'");
  },
};
