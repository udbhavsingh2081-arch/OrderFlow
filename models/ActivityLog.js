const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ActivityLog = sequelize.define(
    "ActivityLog",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        action: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        entityType: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        entityId: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        ipAddress: {
            type: DataTypes.STRING(45),
            allowNull: true
        }
    },
    {
        tableName: "ActivityLogs",
        timestamps: true,
        updatedAt: false
    }
);

module.exports = ActivityLog;
