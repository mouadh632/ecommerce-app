const PDFDocument = require('pdfkit');
const { Readable } = require('stream');

function generateReceiptPdf(order) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      resolve(pdfData);
    });
    doc.on('error', reject);

    // Header
    doc.fontSize(20).text('Order Receipt', { align: 'center' });
    doc.moveDown();

    // Order Info
    doc.fontSize(12).text(`Order ID: ${order._id}`);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleString()}`);
    doc.text(`Total: $${order.total}`);
    doc.moveDown();

    // Shipping Info
    doc.fontSize(14).text('Shipping Information:', { underline: true });
    doc.fontSize(12).text(`Name: ${order.shipping.name}`);
    doc.text(`Address: ${order.shipping.address}`);
    doc.text(`Email: ${order.shipping.email}`);
    doc.text(`Phone: ${order.shipping.phone}`);
    doc.moveDown();

    // Items
    doc.fontSize(14).text('Items:', { underline: true });
    order.items.forEach((item, idx) => {
      doc.fontSize(12).text(
        `${idx + 1}. ${item.name} x ${item.quantity} @ $${item.price} = $${item.price * item.quantity}`
      );
    });
    doc.moveDown();

    // Payment
    doc.fontSize(14).text('Payment Method:', { underline: true });
    doc.fontSize(12).text(order.paymentMethod);
    if (order.paymentMethod === 'Credit Card' && order.card) {
      doc.text(`Card: **** **** **** ${order.card.cardNumber?.slice(-4)}`);
      doc.text(`Card Holder: ${order.card.cardHolder}`);
      doc.text(`Expiry: ${order.card.expiry}`);
    }

    doc.end();
  });
}

module.exports = generateReceiptPdf; 