"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("Orders", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },
            orderNumber: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            buyerId: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: "Users",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT"
            },
            status: {
                type: Sequelize.ENUM("Placed", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"),
                allowNull: false,
                defaultValue: "Placed"
            },
            subtotal: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false
            },
            totalAmount: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false
            },
            shippingAddress: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
            },
            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
            }
        });

        await queryInterface.addIndex("Orders", ["buyerId"]);
        await queryInterface.addIndex("Orders", ["status"]);
    },

    async down(queryInterface) {
        await queryInterface.dropTable("Orders");
    }
};
