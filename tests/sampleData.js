module.exports = [
  {
    orderNumber: 'ORD-2026-90001',
    buyerEmail: 'buyer@orderflow.local',
    status: 'Delivered',
    shippingAddress: '100 Commerce Way, Suite 200, Chicago, IL 60601',
    notes: 'Delivered to loading dock B.',
    items: [
      { sku: 'PKG-BOX-025', quantity: 4 },
      { sku: 'OFF-PRN-100', quantity: 1 },
    ],
  },
  {
    orderNumber: 'ORD-2026-90002',
    buyerEmail: 'buyer@orderflow.local',
    status: 'Shipped',
    shippingAddress: '100 Commerce Way, Suite 200, Chicago, IL 60601',
    notes: 'Priority freight dispatch.',
    items: [
      { sku: 'SAF-GLV-012', quantity: 2 },
    ],
  },
  {
    orderNumber: 'ORD-2026-90003',
    buyerEmail: 'buyer@orderflow.local',
    status: 'Placed',
    shippingAddress: '100 Commerce Way, Suite 200, Chicago, IL 60601',
    notes: 'Awaiting manager confirmation.',
    items: [
      { sku: 'PKG-BOX-025', quantity: 2 },
    ],
  },
];
