require("dotenv").config();
const assert = require("assert");
const http = require("http");
const app = require("../../app");
const sequelize = require("../../config/database");
const User = require("../../models/User");

async function request(server, method, path, body = null, cookie = "") {
    const port = server.address().port;
    const headers = {};
    if (cookie) headers["Cookie"] = cookie;
    let payload = null;
    if (body) {
        payload = new URLSearchParams(body).toString();
        headers["Content-Type"] = "application/x-www-form-urlencoded";
        headers["Content-Length"] = Buffer.byteLength(payload);
    }

    return new Promise((resolve, reject) => {
        const req = http.request({ hostname: "127.0.0.1", port, path, method, headers }, (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
                const setCookie = res.headers["set-cookie"]
                    ? res.headers["set-cookie"].map((c) => c.split(";")[0]).join("; ")
                    : cookie;
                resolve({ status: res.statusCode, headers: res.headers, body: data, cookie: setCookie });
            });
        });
        req.on("error", reject);
        if (payload) req.write(payload);
        req.end();
    });
}

async function runTests() {
    await sequelize.authenticate();
    const server = app.listen(0);
    const testEmail = `testbuyer_${Date.now()}@example.com`;

    try {
        console.log("1. Testing GET /register...");
        const regPage = await request(server, "GET", "/register");
        assert.strictEqual(regPage.status, 200);
        assert.ok(regPage.body.includes("Create Buyer Account"));

        console.log("2. Testing POST /register with mismatched passwords...");
        const mismatchRes = await request(server, "POST", "/register", {
            name: "Test Buyer",
            email: testEmail,
            password: "Password123",
            confirmPassword: "Different123"
        }, regPage.cookie);
        assert.strictEqual(mismatchRes.status, 302);
        assert.strictEqual(mismatchRes.headers.location, "/register");

        console.log("3. Testing POST /register with valid buyer data...");
        const regRes = await request(server, "POST", "/register", {
            name: "Test Buyer",
            email: testEmail,
            companyName: "Test Co",
            phone: "555-0100",
            password: "Password123",
            confirmPassword: "Password123"
        }, regPage.cookie);
        assert.strictEqual(regRes.status, 302);
        assert.strictEqual(regRes.headers.location, "/login");

        console.log("4. Verifying user in MySQL and bcrypt hash...");
        const user = await User.findOne({ where: { email: testEmail } });
        assert.ok(user, "User should exist in MySQL");
        assert.strictEqual(user.role, "buyer");
        assert.ok(user.password.startsWith("$2"), "Password should be bcrypt hashed");

        console.log("5. Testing duplicate email registration...");
        const dupRes = await request(server, "POST", "/register", {
            name: "Test Buyer",
            email: testEmail,
            password: "Password123",
            confirmPassword: "Password123"
        }, regPage.cookie);
        assert.strictEqual(dupRes.status, 302);
        assert.strictEqual(dupRes.headers.location, "/register");

        console.log("6. Testing GET /login...");
        const loginPage = await request(server, "GET", "/login");
        assert.strictEqual(loginPage.status, 200);
        assert.ok(loginPage.body.includes("Welcome Back"));

        console.log("7. Testing POST /login with wrong password...");
        const badLogin = await request(server, "POST", "/login", {
            email: testEmail,
            password: "WrongPassword"
        }, loginPage.cookie);
        assert.strictEqual(badLogin.status, 302);
        assert.strictEqual(badLogin.headers.location, "/login");

        console.log("8. Testing POST /login with valid credentials...");
        const goodLogin = await request(server, "POST", "/login", {
            email: testEmail,
            password: "Password123"
        }, loginPage.cookie);
        assert.strictEqual(goodLogin.status, 302);
        assert.strictEqual(goodLogin.headers.location, "/buyer/dashboard");

        console.log("9. Testing POST /logout...");
        const logoutRes = await request(server, "POST", "/logout", {}, goodLogin.cookie);
        assert.strictEqual(logoutRes.status, 302);
        assert.strictEqual(logoutRes.headers.location, "/login");

        console.log("ALL AUTHENTICATION TESTS PASSED!");
    } finally {
        await User.destroy({ where: { email: testEmail } });
        server.close();
        await sequelize.close();
    }
}

runTests().catch((err) => {
    console.error("TEST FAILED:", err);
    process.exit(1);
});
