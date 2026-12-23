/**
 * Streams a formatted B2B PDF invoice to the HTTP response using historical OrderItem snapshots.
 */
async function streamInvoicePdf({ invoice, order, buyer, items, res }) {
    const { default: PDFDocument } = await import("pdfkit");
    const doc = new PDFDocument({ margin: 50, size: "A4" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${invoice.invoiceNumber}.pdf"`);

    doc.pipe(res);

    // Header
    doc.fillColor("#2170e4").fontSize(22).font("Helvetica-Bold").text("OrderFlow", 50, 50);
    doc.fillColor("#64748b").fontSize(10).font("Helvetica").text("B2B Order Management Platform", 50, 76);

    doc.fillColor("#1e293b").fontSize(18).font("Helvetica-Bold").text("INVOICE", 400, 50, { align: "right" });
    doc.fontSize(10).font("Helvetica")
        .text(`Invoice #: ${invoice.invoiceNumber}`, 350, 74, { align: "right" })
        .text(`Order #: ${order.orderNumber}`, 350, 89, { align: "right" })
        .text(`Date: ${new Date(invoice.invoiceDate).toLocaleDateString()}`, 350, 104, { align: "right" })
        .text(`Status: ${order.status}`, 350, 119, { align: "right" });

    doc.moveTo(50, 145).lineTo(545, 145).strokeColor("#e2e8f0").stroke();

    // Buyer details
    doc.fillColor("#1e293b").fontSize(11).font("Helvetica-Bold").text("Bill To:", 50, 162);
    doc.fontSize(10).font("Helvetica")
        .text(buyer.name, 50, 178)
        .text(buyer.companyName || "Individual Buyer", 50, 193)
        .text(buyer.email, 50, 208)
        .text(`Shipping Address: ${order.shippingAddress}`, 50, 223, { width: 320 });

    // Table header
    const tableTop = 275;
    doc.rect(50, tableTop, 495, 24).fill("#2170e4");
    doc.fillColor("#ffffff").fontSize(9).font("Helvetica-Bold")
        .text("Product", 58, tableTop + 7)
        .text("SKU", 230, tableTop + 7)
        .text("Qty", 330, tableTop + 7, { width: 40, align: "right" })
        .text("Unit Price", 385, tableTop + 7, { width: 70, align: "right" })
        .text("Line Total", 465, tableTop + 7, { width: 72, align: "right" });

    let y = tableTop + 32;
    doc.font("Helvetica").fillColor("#1e293b").fontSize(9);

    items.forEach((item, index) => {
        if (y > 720) {
            doc.addPage();
            y = 50;
        }
        if (index % 2 === 1) {
            doc.rect(50, y - 4, 495, 20).fill("#f8fafc").fillColor("#1e293b");
        }
        doc.text(item.productName, 58, y, { width: 165 })
            .text(item.SKU, 230, y, { width: 95 })
            .text(String(item.quantity), 330, y, { width: 40, align: "right" })
            .text(`$${Number(item.unitPrice).toFixed(2)}`, 385, y, { width: 70, align: "right" })
            .text(`$${Number(item.lineTotal).toFixed(2)}`, 465, y, { width: 72, align: "right" });
        y += 22;
    });

    doc.moveTo(50, y + 8).lineTo(545, y + 8).strokeColor("#e2e8f0").stroke();

    // Totals
    const totalY = y + 20;
    doc.fontSize(10).font("Helvetica")
        .text("Subtotal:", 385, totalY, { width: 70, align: "right" })
        .text(`$${Number(invoice.subtotal).toFixed(2)}`, 465, totalY, { width: 72, align: "right" });

    doc.fontSize(12).font("Helvetica-Bold")
        .text("Total:", 385, totalY + 18, { width: 70, align: "right" })
        .text(`$${Number(invoice.totalAmount).toFixed(2)}`, 465, totalY + 18, { width: 72, align: "right" });

    doc.fontSize(9).font("Helvetica").fillColor("#64748b")
        .text("Thank you for your business with OrderFlow.", 50, 760, { align: "center", width: 495 });

    doc.end();
}

module.exports = {
    streamInvoicePdf
};
