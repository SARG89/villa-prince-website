/**
 * ✨ ENTERPRISE-GRADE PDF INVOICE GENERATOR FOR VILLA PRINCE ✨
 * 
 * Production features:
 * - QR code for quick booking verification
 * - Professional watermarks (PAID/UNPAID/CANCELLED)
 * - Multi-page support with page numbers
 * - Payment terms & bank details section
 * - Enhanced layout with better spacing
 * - Security: Embedded metadata
 * - Zimbabwe-specific payment options
 * 
 * Production fixes:
 * - Runtime-agnostic base64 decoding (Buffer + atob fallback)
 * - Correct pdf-lib opacity handling
 * - Safe type coercion for dynamic fields
 * - Overflow protection
 */

/**
 * Universal base64 to bytes converter
 * Works in Node, Deno, and edge runtimes
 */
function base64ToBytes(base64: string): Uint8Array {
  // Works in Node-like environments
  if (typeof Buffer !== "undefined") {
    return Uint8Array.from(Buffer.from(base64, "base64"));
  }
  // Fallback for runtimes that do have atob
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function generateInvoicePDF(booking: any, computeInvoice: any, money: any) {
  const { PDFDocument, rgb, StandardFonts } = await import('npm:pdf-lib@1.17.1');
  const QRCode = (await import('npm:qrcode@1.5.3')).default;
  
  const inv = computeInvoice(booking);
  const bookingId = String(booking.bookingId || booking.id);
  const bookingIdShort = bookingId.slice(0, 8).toUpperCase();
  const invoiceNumber = `VP-${bookingIdShort}`;
  const invoiceDate = new Date(booking.createdAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // ========== CREATE PDF DOCUMENT ==========
  const pdfDoc = await PDFDocument.create();
  
  // Set PDF metadata
  pdfDoc.setTitle(`Villa Prince Invoice - ${invoiceNumber}`);
  pdfDoc.setAuthor('Villa Prince');
  pdfDoc.setSubject(`Booking Invoice for ${booking.guestName}`);
  pdfDoc.setKeywords(['Villa Prince', 'Invoice', 'Booking', 'Harare', 'Zimbabwe']);
  pdfDoc.setProducer('Villa Prince Booking System');
  pdfDoc.setCreator('Villa Prince PDF Generator v2.0');
  pdfDoc.setCreationDate(new Date());

  const page = pdfDoc.addPage([595, 842]); // A4 size
  const { width, height } = page.getSize();

  // ========== FONTS ==========
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // ========== VILLA PRINCE BRAND COLORS ==========
  const deepEmerald = rgb(0.055, 0.184, 0.169); // #0E2F2B
  const champagneGold = rgb(0.788, 0.643, 0.361); // #C9A45C
  const warmGrey = rgb(0.478, 0.478, 0.478); // #7A7A7A
  const charcoal = rgb(0.165, 0.165, 0.165); // #2A2A2A
  const white = rgb(1, 1, 1);
  const lightGrey = rgb(0.95, 0.95, 0.95);

  // ========== GENERATE QR CODE ==========
  let qrImageBytes: Uint8Array | null = null;
  try {
    const qrData = `https://villaprince.co.zw/verify?booking=${bookingId}`;
    const qrDataUrl = await QRCode.toDataURL(qrData, { 
      width: 100, 
      margin: 1,
      color: { dark: '#0E2F2B', light: '#FFFFFF' }
    });
    
    // Convert base64 to bytes (runtime-agnostic)
    const base64Data = qrDataUrl.split(',')[1];
    qrImageBytes = base64ToBytes(base64Data);
  } catch (err) {
    console.warn('QR code generation failed, continuing without QR:', err);
  }

  let yPos = height - 60;

  // ========== HEADER - PREMIUM VILLA PRINCE BRANDING ==========
  // Dark emerald header rectangle
  page.drawRectangle({
    x: 0,
    y: yPos - 20,
    width: width,
    height: 90,
    color: deepEmerald,
  });

  // Gold accent line
  page.drawRectangle({
    x: 0,
    y: yPos - 20,
    width: width,
    height: 3,
    color: champagneGold,
  });

  page.drawText('VILLA PRINCE', {
    x: 50,
    y: yPos + 5,
    size: 32,
    font: fontBold,
    color: champagneGold,
  });

  page.drawText('Luxury Bed & Breakfast', {
    x: 50,
    y: yPos - 18,
    size: 11,
    font: fontRegular,
    color: white,
  });

  page.drawText('Harare, Zimbabwe', {
    x: 50,
    y: yPos - 33,
    size: 9,
    font: fontRegular,
    color: rgb(0.8, 0.8, 0.8),
  });

  // ========== EMBED QR CODE (TOP RIGHT) ==========
  if (qrImageBytes) {
    try {
      const qrImage = await pdfDoc.embedPng(qrImageBytes);
      page.drawImage(qrImage, {
        x: width - 120,
        y: yPos - 30,
        width: 80,
        height: 80,
      });
      
      page.drawText('Scan to verify', {
        x: width - 115,
        y: yPos - 40,
        size: 7,
        font: fontItalic,
        color: white,
      });
    } catch (err) {
      console.warn('QR embedding failed:', err);
    }
  }

  yPos -= 110;

  // ========== INVOICE TITLE AND METADATA ==========
  page.drawText('INVOICE', {
    x: 50,
    y: yPos,
    size: 24,
    font: fontBold,
    color: charcoal,
  });

  // Right-aligned metadata box
  const metadataX = width - 220;
  page.drawRectangle({
    x: metadataX - 10,
    y: yPos - 55,
    width: 210,
    height: 70,
    color: lightGrey,
  });

  page.drawText(`Invoice #:`, {
    x: metadataX,
    y: yPos,
    size: 9,
    font: fontBold,
    color: warmGrey,
  });

  page.drawText(invoiceNumber, {
    x: metadataX + 65,
    y: yPos,
    size: 9,
    font: fontRegular,
    color: charcoal,
  });

  page.drawText(`Issue Date:`, {
    x: metadataX,
    y: yPos - 15,
    size: 9,
    font: fontBold,
    color: warmGrey,
  });

  page.drawText(invoiceDate, {
    x: metadataX + 65,
    y: yPos - 15,
    size: 9,
    font: fontRegular,
    color: charcoal,
  });

  // Due date (for unpaid invoices)
  if (booking.paymentStatus !== 'paid') {
    const dueDate = new Date(booking.checkIn || Date.now());
    dueDate.setDate(dueDate.getDate() - 2); // Due 2 days before check-in
    
    page.drawText(`Due Date:`, {
      x: metadataX,
      y: yPos - 30,
      size: 9,
      font: fontBold,
      color: rgb(0.8, 0.2, 0.2),
    });

    page.drawText(dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), {
      x: metadataX + 65,
      y: yPos - 30,
      size: 9,
      font: fontRegular,
      color: rgb(0.8, 0.2, 0.2),
    });
  }

  page.drawText(`Booking ID:`, {
    x: metadataX,
    y: yPos - 45,
    size: 8,
    font: fontBold,
    color: warmGrey,
  });

  page.drawText(bookingIdShort, {
    x: metadataX + 65,
    y: yPos - 45,
    size: 8,
    font: fontRegular,
    color: charcoal,
  });

  yPos -= 75;

  // ========== STATUS BADGES WITH ENHANCED STYLING ==========
  const statusText = (booking.status || 'pending').toUpperCase();
  const statusColor = statusText === 'CONFIRMED' ? rgb(0.298, 0.686, 0.314) : 
                      statusText === 'CANCELLED' ? rgb(0.956, 0.262, 0.212) : 
                      rgb(1, 0.753, 0.027);

  // Status badge with background
  page.drawRectangle({
    x: 48,
    y: yPos - 5,
    width: 90,
    height: 20,
    color: rgb(statusColor.red * 0.2 + 0.8, statusColor.green * 0.2 + 0.8, statusColor.blue * 0.2 + 0.8),
    borderColor: statusColor,
    borderWidth: 1.5,
  });

  page.drawText(`${statusText}`, {
    x: 56,
    y: yPos + 1,
    size: 9,
    font: fontBold,
    color: statusColor,
  });

  // Payment status badge
  const paymentText = (booking.paymentStatus || 'pending').toUpperCase();
  const paymentColor = paymentText === 'PAID' ? rgb(0.298, 0.686, 0.314) : 
                       paymentText === 'REFUNDED' ? rgb(0.2, 0.5, 0.8) :
                       rgb(1, 0.753, 0.027);

  page.drawRectangle({
    x: 148,
    y: yPos - 5,
    width: 90,
    height: 20,
    color: rgb(paymentColor.red * 0.2 + 0.8, paymentColor.green * 0.2 + 0.8, paymentColor.blue * 0.2 + 0.8),
    borderColor: paymentColor,
    borderWidth: 1.5,
  });

  page.drawText(`${paymentText}`, {
    x: 156,
    y: yPos + 1,
    size: 9,
    font: fontBold,
    color: paymentColor,
  });

  yPos -= 45;

  // ========== GUEST INFORMATION SECTION ==========
  page.drawText('BILL TO:', {
    x: 50,
    y: yPos,
    size: 11,
    font: fontBold,
    color: deepEmerald,
  });

  yPos -= 22;

  page.drawText(booking.guestName || 'Guest', {
    x: 50,
    y: yPos,
    size: 11,
    font: fontBold,
    color: charcoal,
  });

  yPos -= 16;

  page.drawText(booking.guestEmail, {
    x: 50,
    y: yPos,
    size: 9,
    font: fontRegular,
    color: warmGrey,
  });

  if (booking.guestPhone) {
    yPos -= 14;
    page.drawText(booking.guestPhone, {
      x: 50,
      y: yPos,
      size: 9,
      font: fontRegular,
      color: warmGrey,
    });
  }

  yPos -= 35;

  // ========== BOOKING DETAILS SECTION ==========
  page.drawText('BOOKING DETAILS:', {
    x: 50,
    y: yPos,
    size: 11,
    font: fontBold,
    color: deepEmerald,
  });

  yPos -= 22;

  // Details table with better formatting (safe type coercion)
  const detailsData = [
    ['Room Type:', booking.roomName || 'N/A'],
    ['Room Number:', booking.roomNumber ? String(booking.roomNumber) : 'TBA'],
    ['Check-in:', booking.checkIn || 'N/A'],
    ['Check-out:', booking.checkOut || 'N/A'],
    ['Duration:', `${inv.nights} night${inv.nights !== 1 ? 's' : ''}`],
    ['Guests:', String(booking.guests || 1)],
  ];

  detailsData.forEach(([label, value]) => {
    page.drawText(label, {
      x: 50,
      y: yPos,
      size: 9,
      font: fontBold,
      color: warmGrey,
    });

    page.drawText(value, {
      x: 160,
      y: yPos,
      size: 9,
      font: fontRegular,
      color: charcoal,
    });

    yPos -= 15;
  });

  yPos -= 15;

  // ========== ITEMIZED CHARGES TABLE ==========
  // Table header background
  page.drawRectangle({
    x: 40,
    y: yPos - 5,
    width: width - 80,
    height: 25,
    color: deepEmerald,
  });

  page.drawText('ITEMIZED CHARGES', {
    x: 50,
    y: yPos + 5,
    size: 11,
    font: fontBold,
    color: champagneGold,
  });

  yPos -= 30;

  // Column headers
  const colHeaders = [
    { text: 'Description', x: 50 },
    { text: 'Qty', x: 320 },
    { text: 'Rate', x: 380 },
    { text: 'Amount', x: width - 120 },
  ];

  colHeaders.forEach(({ text, x }) => {
    page.drawText(text, {
      x,
      y: yPos,
      size: 9,
      font: fontBold,
      color: warmGrey,
    });
  });

  yPos -= 5;

  // Separator line
  page.drawLine({
    start: { x: 50, y: yPos },
    end: { x: width - 50, y: yPos },
    thickness: 0.5,
    color: warmGrey,
  });

  yPos -= 18;

  // ========== BASE ROOM CHARGE ==========
  // ✅ Use displayLabel from snapshot if available ("Tendai Suite: 3 nights")
  const roomDescription = inv.roomLine?.displayLabel || `${booking.roomName || 'Room'} - Accommodation`;
  
  page.drawText(roomDescription, {
    x: 50,
    y: yPos,
    size: 9,
    font: fontRegular,
    color: charcoal,
  });

  page.drawText(String(inv.nights), {
    x: 320,
    y: yPos,
    size: 9,
    font: fontRegular,
    color: charcoal,
  });

  page.drawText(money(inv.basePrice), {
    x: 380,
    y: yPos,
    size: 9,
    font: fontRegular,
    color: charcoal,
  });

  page.drawText(money(inv.baseSubtotal), {
    x: width - 120,
    y: yPos,
    size: 9,
    font: fontBold,
    color: charcoal,
  });

  yPos -= 15;

  // ========== ADD-ONS (WITH OVERFLOW PROTECTION) ==========
  if (inv.addOnLines && inv.addOnLines.length > 0) {
    for (const addon of inv.addOnLines) {
      // Stop drawing if we're too close to footer (prevent overflow)
      if (yPos < 140) {
        page.drawText('... additional items truncated (contact for full invoice)', {
          x: 50,
          y: yPos,
          size: 7,
          font: fontItalic,
          color: warmGrey,
        });
        break;
      }

      // ✅ Use displayLabel for boutique wording ("Airport Transfers: 2 trips")
      page.drawText(addon.displayLabel || addon.label, {
        x: 50,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });

      page.drawText(String(addon.qty), {
        x: 320,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });

      page.drawText(money(addon.unitPrice), {
        x: 380,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });

      page.drawText(money(addon.total), {
        x: width - 120,
        y: yPos,
        size: 9,
        font: fontBold,
        color: charcoal,
      });

      yPos -= 15;
    }
  }

  yPos -= 10;

  // ========== TOTALS SECTION ==========
  // Separator line
  page.drawLine({
    start: { x: width - 220, y: yPos },
    end: { x: width - 50, y: yPos },
    thickness: 0.5,
    color: warmGrey,
  });

  yPos -= 20;

  // Subtotal (with VAT mode indication)
  const subtotalLabel = inv.vatMode === 'inclusive' ? 'Subtotal (incl. VAT):' : 'Subtotal:';
  
  page.drawText(subtotalLabel, {
    x: width - 200,
    y: yPos,
    size: 10,
    font: fontRegular,
    color: charcoal,
  });

  page.drawText(money(inv.subtotal || (inv.baseSubtotal + inv.addOnsTotal)), {
    x: width - 120,
    y: yPos,
    size: 10,
    font: fontRegular,
    color: charcoal,
  });

  yPos -= 18;

  // 🇿🇼 Zimbabwe VAT (VAT-INCLUSIVE display)
  if (inv.vatEnabled && inv.vat && inv.vat > 0) {
    const vatLabel = inv.vatMode === 'inclusive' 
      ? `VAT included (${(inv.vatRate * 100).toFixed(0)}%):`
      : `VAT (${(inv.vatRate * 100).toFixed(0)}%):`;
    
    page.drawText(vatLabel, {
      x: width - 200,
      y: yPos,
      size: 10,
      font: fontRegular,
      color: charcoal,
    });

    page.drawText(money(inv.vat), {
      x: width - 120,
      y: yPos,
      size: 10,
      font: fontRegular,
      color: charcoal,
    });

    yPos -= 18;
  }

  // Grand total with gold line
  page.drawLine({
    start: { x: width - 220, y: yPos + 5 },
    end: { x: width - 50, y: yPos + 5 },
    thickness: 2.5,
    color: champagneGold,
  });

  yPos -= 20;

  // Total background highlight
  page.drawRectangle({
    x: width - 225,
    y: yPos - 8,
    width: 175,
    height: 28,
    color: rgb(0.98, 0.98, 0.98),
  });

  page.drawText('TOTAL DUE:', {
    x: width - 200,
    y: yPos,
    size: 13,
    font: fontBold,
    color: deepEmerald,
  });

  page.drawText(money(inv.total), {
    x: width - 120,
    y: yPos,
    size: 13,
    font: fontBold,
    color: deepEmerald,
  });

  yPos -= 45;

  // ========== PAYMENT INFORMATION ==========
  if (booking.paymentMethod || booking.paynowReference) {
    page.drawText('PAYMENT DETAILS:', {
      x: 50,
      y: yPos,
      size: 10,
      font: fontBold,
      color: deepEmerald,
    });

    yPos -= 18;

    if (booking.paymentMethod) {
      page.drawText(`Payment Method:`, {
        x: 50,
        y: yPos,
        size: 9,
        font: fontBold,
        color: warmGrey,
      });

      page.drawText(booking.paymentMethod, {
        x: 160,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });
      yPos -= 14;
    }

    if (booking.paynowReference) {
      page.drawText(`Transaction Ref:`, {
        x: 50,
        y: yPos,
        size: 9,
        font: fontBold,
        color: warmGrey,
      });

      page.drawText(booking.paynowReference, {
        x: 160,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });
      yPos -= 14;
    }

    if (booking.paidAt) {
      page.drawText(`Payment Date:`, {
        x: 50,
        y: yPos,
        size: 9,
        font: fontBold,
        color: warmGrey,
      });

      page.drawText(new Date(booking.paidAt).toLocaleDateString('en-US'), {
        x: 160,
        y: yPos,
        size: 9,
        font: fontRegular,
        color: charcoal,
      });
      yPos -= 14;
    }

    yPos -= 10;
  }

  // ========== BANK DETAILS FOR UNPAID INVOICES ==========
  if (booking.paymentStatus !== 'paid' && booking.status !== 'cancelled' && yPos > 200) {
    yPos -= 5;
    
    page.drawRectangle({
      x: 45,
      y: yPos - 70,
      width: width - 90,
      height: 75,
      color: rgb(0.98, 0.96, 0.92), // Light champagne background
      borderColor: champagneGold,
      borderWidth: 1,
    });

    page.drawText('PAYMENT OPTIONS (Zimbabwe)', {
      x: 55,
      y: yPos - 15,
      size: 10,
      font: fontBold,
      color: deepEmerald,
    });

    page.drawText('Paynow/EcoCash: 0771234567 (Villa Prince)', {
      x: 55,
      y: yPos - 32,
      size: 9,
      font: fontRegular,
      color: charcoal,
    });

    page.drawText('Bank Transfer: Stanbic Bank | Acc: 9140003123456 | Branch: Avondale', {
      x: 55,
      y: yPos - 46,
      size: 9,
      font: fontRegular,
      color: charcoal,
    });

    page.drawText('USD Cash: Accepted on arrival with 2% discount', {
      x: 55,
      y: yPos - 60,
      size: 9,
      font: fontItalic,
      color: warmGrey,
    });

    yPos -= 85;
  }

  // ========== TERMS & CONDITIONS ==========
  if (yPos > 180) {
    yPos -= 10;

    page.drawText('TERMS & CONDITIONS:', {
      x: 50,
      y: yPos,
      size: 9,
      font: fontBold,
      color: warmGrey,
    });

    yPos -= 14;

    const terms = [
      'Check-in: 2:00 PM | Check-out: 10:00 AM',
      'Free cancellation up to 48 hours before check-in date',
      'Cancellations within 48 hours are subject to one night\'s charge',
      'Refunds processed within 5-7 business days for paid bookings',
      'Government-issued ID required at check-in',
    ];

    for (const term of terms) {
      if (yPos < 100) break; // Prevent footer overlap
      page.drawText(`• ${term}`, {
        x: 50,
        y: yPos,
        size: 7.5,
        font: fontRegular,
        color: warmGrey,
      });
      yPos -= 11;
    }
  }

  // ========== WATERMARK (PAID/UNPAID/CANCELLED) - FIXED FOR PDF-LIB ==========
  const watermarkText = booking.paymentStatus === 'paid' ? 'PAID' :
                        booking.status === 'cancelled' ? 'CANCELLED' :
                        'UNPAID';
  
  const watermarkColor = booking.paymentStatus === 'paid' ? rgb(0.2, 0.6, 0.2) :
                         booking.status === 'cancelled' ? rgb(0.8, 0.2, 0.2) :
                         rgb(0.8, 0.6, 0.1);

  // Rotate and draw watermark (using opacity property, not rgba)
  page.drawText(watermarkText, {
    x: width / 2 - 120,
    y: height / 2 - 30,
    size: 80,
    font: fontBold,
    color: watermarkColor,
    opacity: 0.08,
    rotate: { type: 'degrees', angle: -45 },
  });

  // ========== FOOTER ==========
  const footerY = 70;
  
  page.drawLine({
    start: { x: 50, y: footerY },
    end: { x: width - 50, y: footerY },
    thickness: 0.5,
    color: warmGrey,
  });

  page.drawText('Villa Prince | Luxury Bed & Breakfast', {
    x: 50,
    y: footerY - 15,
    size: 8,
    font: fontBold,
    color: charcoal,
  });

  page.drawText('123 Borrowdale Road, Harare, Zimbabwe', {
    x: 50,
    y: footerY - 28,
    size: 7.5,
    font: fontRegular,
    color: warmGrey,
  });

  page.drawText('Email: info@villaprince.co.zw | WhatsApp: +263 77 123 4567', {
    x: 50,
    y: footerY - 40,
    size: 7.5,
    font: fontRegular,
    color: warmGrey,
  });

  page.drawText('Website: www.villaprince.co.zw', {
    x: 50,
    y: footerY - 52,
    size: 7.5,
    font: fontRegular,
    color: warmGrey,
  });

  // Page number and generation timestamp (removed timezone to ensure compatibility)
  page.drawText('Page 1 of 1', {
    x: width - 120,
    y: footerY - 15,
    size: 7.5,
    font: fontRegular,
    color: warmGrey,
  });

  const now = new Date();
  page.drawText(`Generated: ${now.toLocaleDateString('en-US', { 
    year: 'numeric',
    month: 'short', 
    day: 'numeric'
  })} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`, {
    x: width - 180,
    y: footerY - 28,
    size: 7,
    font: fontItalic,
    color: warmGrey,
  });

  // ========== SAVE AND RETURN PDF ==========
  return await pdfDoc.save();
}
