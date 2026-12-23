"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("StockMovements", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },
            productId: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: "Products",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT"
            },
            userId: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: "Users",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "SET NULL"
            },
            movementType: {
                type: Sequelize.ENUM("stock_in", "stock_out", "order_reserved", "order_cancelled", "adjustment"),
                allowNull: false
            },
            quantity: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            previousStock: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            newStock: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            referenceType: {
                type: Sequelize.STRING(50),
                allowNull: true
            },
            referenceId: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            reason: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
            }
        });

        await queryInterface.addIndex("StockMovements", ["productId"]);
        await queryInterface.addIndex("StockMovements", ["userId"]);
    },

    async down(queryInterface) {
        await queryInterface.dropTable("StockMovements");
    }
};
