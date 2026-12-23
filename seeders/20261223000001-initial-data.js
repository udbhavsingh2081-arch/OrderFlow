"use strict";
const bcrypt = require("bcryptjs");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const passwordHash = await bcrypt.hash("OrderFlow123!", 12);
        const now = new Date();

        await queryInterface.bulkInsert(
            "Users",
            [
                {
                    name: "System Admin",
                    email: "admin@orderflow.local",
                    password: passwordHash,
                    role: "admin",
                    companyName: "OrderFlow HQ",
                    phone: "555-0101",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Fulfillment Manager",
                    email: "manager@orderflow.local",
                    password: passwordHash,
                    role: "manager",
                    companyName: "OrderFlow Logistics",
                    phone: "555-0102",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Acme Wholesale Buyer",
                    email: "buyer@orderflow.local",
                    password: passwordHash,
                    role: "buyer",
                    companyName: "Acme Distributors LLC",
                    phone: "555-0103",
                    address: "100 Commerce Way, Suite 200, Chicago, IL 60601",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                }
            ],
            { ignoreDuplicates: true }
        );

        await queryInterface.bulkInsert(
            "Categories",
            [
                {
                    name: "Packaging Supplies",
                    description: "Boxes, tape, and protective shipping materials",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Office & Warehouse",
                    description: "Label printers, scanners, and warehouse essentials",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Industrial Safety",
                    description: "Gloves, vests, and workplace safety gear",
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                }
            ],
            { ignoreDuplicates: true }
        );

        const [categories] = await queryInterface.sequelize.query(
            "SELECT id, name FROM Categories;"
        );
        const catMap = {};
        categories.forEach((c) => {
            catMap[c.name] = c.id;
        });

        await queryInterface.bulkInsert(
            "Products",
            [
                {
                    name: "Heavy-Duty Corrugated Boxes (25-Pack)",
                    SKU: "PKG-BOX-025",
                    description: "Double-wall corrugated shipping cartons for wholesale freight.",
                    price: 45.0,
                    stock: 120,
                    lowStockThreshold: 15,
                    categoryId: catMap["Packaging Supplies"],
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Thermal Shipping Label Printer",
                    SKU: "OFF-PRN-100",
                    description: "High-speed USB thermal barcode and shipping label printer.",
                    price: 189.99,
                    stock: 25,
                    lowStockThreshold: 5,
                    categoryId: catMap["Office & Warehouse"],
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                },
                {
                    name: "Cut-Resistant Warehouse Gloves (12-Pair)",
                    SKU: "SAF-GLV-012",
                    description: "ANSI A4 cut-resistant work gloves for fulfillment teams.",
                    price: 38.5,
                    stock: 8,
                    lowStockThreshold: 10,
                    categoryId: catMap["Industrial Safety"],
                    isActive: true,
                    createdAt: now,
                    updatedAt: now
                }
            ],
            { ignoreDuplicates: true }
        );
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete("Products", null, {});
        await queryInterface.bulkDelete("Categories", null, {});
        await queryInterface.bulkDelete("Users", {
            email: ["admin@orderflow.local", "manager@orderflow.local", "buyer@orderflow.local"]
        });
    }
};
