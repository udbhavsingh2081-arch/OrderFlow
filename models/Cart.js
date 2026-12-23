const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Cart = sequelize.define(
    "Cart",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        buyerId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true
        }
    },
    {
        tableName: "Carts",
        timestamps: true
    }
);

module.exports = Cart;
