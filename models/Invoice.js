const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Invoice = sequelize.define(
    "Invoice",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        invoiceNumber: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        orderId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true
        },
        buyerId: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        subtotal: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        },
        totalAmount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        },
        invoiceDate: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        pdfPath: {
            type: DataTypes.STRING(255),
            allowNull: true
        }
    },
    {
        tableName: "Invoices",
        timestamps: true
    }
);

module.exports = Invoice;
