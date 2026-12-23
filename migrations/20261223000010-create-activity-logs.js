"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("ActivityLogs", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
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
            action: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            entityType: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            entityId: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            ipAddress: {
                type: Sequelize.STRING(45),
                allowNull: true
            },
            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
            }
        });

        await queryInterface.addIndex("ActivityLogs", ["userId"]);
        await queryInterface.addIndex("ActivityLogs", ["action"]);
        await queryInterface.addIndex("ActivityLogs", ["entityType", "entityId"]);
    },

    async down(queryInterface) {
        await queryInterface.dropTable("ActivityLogs");
    }
};
