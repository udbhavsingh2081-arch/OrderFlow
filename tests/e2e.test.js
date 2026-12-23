require("dotenv").config();
const assert = require("assert");
const http = require("http");
const app = require("../app");
const {
    sequelize,
    User,
    Category,
    Product,
    Order,
    StockMovement,
    ActivityLog
} = require("../models");

async function req(server, method, path, body = null, cookie = "", isJson = false) {
    const port = server.address().port;
    const headers = {};
    if (cookie) headers["Cookie"] = cookie;
    let payload = null;
    if (body) {
        if (isJson) {
            payload = JSON.stringify(body);
            headers["Content-Type"] = "application/json";
        } else {
            payload = new URLSearchParams(body).toString();
            headers["Content-Type"] = "application/x-www-form-urlencoded";
        }
        headers["Content-Length"] = Buffer.byteLength(payload);
    }

    return new Promise((resolve, reject) => {
        const r = http.request({ hostname: "127.0.0.1", port, path, method, headers }, (res) => {
            const chunks = [];
            res.on("data", (c) => chunks.push(c));
            res.on("end", () => {
                const buf = Buffer.concat(chunks);
                const setCookie = res.headers["set-cookie"]
                    ? res.headers["set-cookie"].map((c) => c.split(";")[0]).join("; ")
                    : cookie;
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    body: buf.toString("utf8"),
                    buffer: buf,
                    cookie: setCookie
                });
            });
        });
        r.on("error", reject);
        if (payload) r.write(payload);
        r.end();
    });
}

async function run() {
    await sequelize.authenticate();
    const server = app.listen(0);

    try {
        console.log("1. Testing unauthenticated access protection...");
        const unauthAdmin = await req(server, "GET", "/admin/dashboard");
        assert.strictEqual(unauthAdmin.status, 302);
        assert.strictEqual(unauthAdmin.headers.location, "/login");

        const unauthApi = await req(server, "GET", "/api/admin/dashboard", null, "", true);
        assert.strictEqual(unauthApi.status, 401);

        console.log("2. Testing Buyer login & RBAC (403 on admin/manager routes)...");
        const buyerLogin = await req(server, "POST", "/api/auth/login", {
            email: "buyer@orderflow.local",
            password: "OrderFlow123!"
        }, "", true);
        assert.strictEqual(buyerLogin.status, 200);
        const buyerCookie = buyerLogin.cookie;

        const buyerHitAdmin = await req(server, "GET", "/admin/dashboard", null, buyerCookie);
        assert.strictEqual(buyerHitAdmin.status, 403);

        const buyerHitAdminApi = await req(server, "GET", "/api/admin/dashboard", null, buyerCookie, true);
        assert.strictEqual(buyerHitAdminApi.status, 403);

        console.log("3. Testing Product Catalog & Cart API...");
        const prodList = await req(server, "GET", "/api/products", null, buyerCookie, true);
        assert.strictEqual(prodList.status, 200);
        const prodJson = JSON.parse(prodList.body);
        assert.ok(prodJson.data.items.length >= 1);
        const testProduct = prodJson.data.items[0];
        const initialStock = testProduct.stock;

        const invalidCart = await req(server, "POST", "/api/cart/items", {
            productId: testProduct.id,
            quantity: 0
        }, buyerCookie, true);
        assert.strictEqual(invalidCart.status, 400);

        const excessCart = await req(server, "POST", "/api/cart/items", {
            productId: testProduct.id,
            quantity: initialStock + 500
        }, buyerCookie, true);
        assert.strictEqual(excessCart.status, 400);

        const addCart = await req(server, "POST", "/api/cart/items", {
            productId: testProduct.id,
            quantity: 2
        }, buyerCookie, true);
        assert.strictEqual(addCart.status, 201);

        console.log("4. Testing Order Placement, Stock Deduction & Invoice PDF...");
        const orderRes = await req(server, "POST", "/api/orders", {
            shippingAddress: "123 B2B Street, Suite 400, Chicago, IL",
            notes: "E2E test order"
        }, buyerCookie, true);
        assert.strictEqual(orderRes.status, 201);
        const orderData = JSON.parse(orderRes.body).data;
        assert.strictEqual(orderData.status, "Placed");

        const afterOrderProduct = await Product.findByPk(testProduct.id);
        assert.strictEqual(afterOrderProduct.stock, initialStock - 2);

        const pdfRes = await req(server, "GET", `/orders/${orderData.id}/invoice`, null, buyerCookie);
        assert.strictEqual(pdfRes.status, 200);
        assert.strictEqual(pdfRes.headers["content-type"], "application/pdf");
        assert.ok(pdfRes.buffer.slice(0, 4).toString() === "%PDF", "Response should be a valid PDF");

        console.log("5. Testing Manager Login & Order Fulfillment...");
        const mgrLogin = await req(server, "POST", "/api/auth/login", {
            email: "manager@orderflow.local",
            password: "OrderFlow123!"
        }, "", true);
        assert.strictEqual(mgrLogin.status, 200);
        const mgrCookie = mgrLogin.cookie;

        const invalidTransition = await req(server, "PATCH", `/api/orders/${orderData.id}/status`, {
            status: "Delivered"
        }, mgrCookie, true);
        assert.strictEqual(invalidTransition.status, 400);

        const confirmRes = await req(server, "PATCH", `/api/orders/${orderData.id}/status`, {
            status: "Confirmed"
        }, mgrCookie, true);
        assert.strictEqual(confirmRes.status, 200);
        assert.strictEqual(JSON.parse(confirmRes.body).data.status, "Confirmed");

        console.log("6. Testing Order Cancellation & Single Stock Restoration...");
        const cancelRes = await req(server, "PATCH", `/api/orders/${orderData.id}/cancel`, {}, buyerCookie, true);
        assert.strictEqual(cancelRes.status, 200);
        assert.strictEqual(JSON.parse(cancelRes.body).data.status, "Cancelled");

        const restoredProduct = await Product.findByPk(testProduct.id);
        assert.strictEqual(restoredProduct.stock, initialStock);

        const repeatCancel = await req(server, "PATCH", `/api/orders/${orderData.id}/cancel`, {}, buyerCookie, true);
        assert.strictEqual(repeatCancel.status, 400);

        console.log("7. Testing Admin Dashboard, Reports & Health...");
        const adminLogin = await req(server, "POST", "/api/auth/login", {
            email: "admin@orderflow.local",
            password: "OrderFlow123!"
        }, "", true);
        assert.strictEqual(adminLogin.status, 200);
        const adminCookie = adminLogin.cookie;

        const dashRes = await req(server, "GET", "/admin/dashboard", null, adminCookie);
        assert.strictEqual(dashRes.status, 200);
        assert.ok(dashRes.body.includes("Admin Dashboard"));

        const repRes = await req(server, "GET", "/api/admin/reports", null, adminCookie, true);
        assert.strictEqual(repRes.status, 200);

        const healthRes = await req(server, "GET", "/health");
        assert.strictEqual(healthRes.status, 200);
        assert.strictEqual(JSON.parse(healthRes.body).status, "ok");

        // Cleanup test order artifacts
        await StockMovement.destroy({ where: { referenceType: "Order", referenceId: orderData.id } });
        await ActivityLog.destroy({ where: { entityType: "Order", entityId: orderData.id } });
        await Order.destroy({ where: { id: orderData.id } });

        console.log("ALL END-TO-END TESTS PASSED!");
    } finally {
        server.close();
        await sequelize.close();
    }
}

run().catch((err) => {
    console.error("E2E TEST FAILED:", err);
    process.exit(1);
});
