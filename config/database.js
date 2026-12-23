const { Sequelize } = require("sequelize");
const mysql2 = require("mysql2");
require("dotenv").config();

const useSsl = process.env.NODE_ENV === "production" || process.env.DB_SSL === "true";

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        dialect: "mysql",
        dialectModule: mysql2,
        logging: process.env.NODE_ENV === "production" ? false : console.log,
        ...(useSsl
            ? {
                  dialectOptions: {
                      ssl: {
                          require: true,
                          rejectUnauthorized: false
                      }
                  }
              }
            : {})
    }
);

module.exports = sequelize;
