const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const StockMovement = sequelize.define(
    "StockMovement",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        productId: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        movementType: {
            type: DataTypes.ENUM("stock_in", "stock_out", "order_reserved", "order_cancelled", "adjustment"),
            allowNull: false
        },
        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        previousStock: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        newStock: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        referenceType: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        referenceId: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        reason: {
            type: DataTypes.STRING(255),
            allowNull: true
        }
    },
    {
        tableName: "StockMovements",
        timestamps: true,
        updatedAt: false
    }
);

module.exports = StockMovement;
