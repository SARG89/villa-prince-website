# Client Portal - Setup Instructions

## Overview

This is a comprehensive client portal system for web hosting and service agencies. It includes client management, support tickets, invoicing, service renewals, and product catalog.

## Features Implemented

### Client Portal
- ✅ Login/Logout with Supabase Auth
- ✅ Account profile management (company, contacts, billing address, VAT)
- ✅ Services overview with renewal tracking
- ✅ Status badges (Active/Expiring Soon/Expired)
- ✅ Renewal dates with countdown
- ✅ Notifications area

### Support Tickets
- ✅ Create tickets (subject, priority, category, message)
- ✅ Ticket attachments support
- ✅ Ticket statuses (Open, In Progress, Waiting on Client, Resolved, Closed)
- ✅ Threaded replies between client and staff
- ✅ Search and filter tickets
- ✅ Unread reply indicators

### Invoices & Payments
- ✅ Invoice list with status (Paid/Unpaid/Overdue)
- ✅ Invoice detail view with line items
- ✅ Stripe payment integration (placeholder)
- ✅ PDF download support (placeholder)

### Service Renewals
- ✅ Renewal date tracking per service
- ✅ Automatic reminders (30/14/7 days)
- ✅ Manual renew button
- ✅ Renewal history logging

### Product Catalog
- ✅ Browse available services/add-ons
- ✅ One-click purchase flow
- ✅ Category organization
- ✅ Feature lists

### Admin Portal
- ✅ Dashboard with key metrics
- ✅ Client management
- ✅ Ticket management (view all, assign, update status)
- ✅ Invoice management (create, mark paid, resend)
- ✅ Product management
- ✅ Activity logging

### Role System
- ✅ 3 roles: Client, Staff, Admin
- ✅ Role-based access control
- ✅ Different dashboards per role

## Setup Steps

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note your Project URL and API keys (you'll need these)

### 2. Configure Supabase Connection

The app is already connected to Supabase. The connection details are in `/utils/supabase/info.tsx`.

### 3. Seed Demo Data

To populate the database with demo data:

1. Navigate to your Supabase project dashboard
2. Go to "SQL Editor"
3. The seed script creates:
   - Demo admin user: `admin@demo.com` / `admin123`
   - Demo client user: `client@demo.com` / `client123`
   - Sample services, tickets, invoices, and products

Alternatively, you can run the seed script from the Supabase Functions terminal.

### 4. Test the Application

1. Open the application
2. Click "Sign up" to create a new account, or use demo credentials:
   - **Admin**: admin@demo.com / admin123
   - **Client**: client@demo.com / client123

### 5. Optional: Configure Stripe (For Payments)

To enable real payment processing:

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your API keys (test mode to start)
3. Add Stripe integration to the server code:
   - Install Stripe SDK: `npm:stripe`
   - Update payment endpoints in `/supabase/functions/server/index.tsx`
   - Create checkout sessions for invoice payments
   - Set up webhooks to handle payment confirmations

4. Add your Stripe keys as environment variables in Supabase:
   - Go to Project Settings > Edge Functions
   - Add secrets: `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`

### 6. Optional: Configure Email Notifications

For sending email notifications:

1. Choose an email service (SendGrid, Resend, AWS SES, etc.)
2. Add email service credentials to Supabase secrets
3. Implement email sending in server endpoints:
   - Ticket created/updated notifications
   - Invoice notifications
   - Renewal reminders

**Recommended: Resend.com**
```typescript
// Example with Resend
import { Resend } from 'npm:resend';
const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

await resend.emails.send({
  from: 'support@yourdomain.com',
  to: userEmail,
  subject: 'New Support Ticket Created',
  html: emailTemplate,
});
```

### 7. Optional: Configure File Storage

For ticket attachments:

1. Supabase Storage is already integrated
2. Create a storage bucket in Supabase:
   - Go to Storage in Supabase dashboard
   - Create bucket named `make-f4a8a6e8-attachments`
   - Set to Private
3. The server will automatically upload files to this bucket

### 8. Optional: PDF Invoice Generation

To generate PDF invoices:

1. Install a PDF library like `npm:pdfkit` or `jsr:@pdfme/generator`
2. Update the `/invoices/:id/pdf` endpoint to generate PDFs
3. Example with PDFKit:

```typescript
import PDFDocument from 'npm:pdfkit';

app.get('/make-server-f4a8a6e8/invoices/:id/pdf', async (c) => {
  const invoice = // ... fetch invoice
  
  const doc = new PDFDocument();
  const chunks: Uint8Array[] = [];
  
  doc.on('data', (chunk) => chunks.push(chunk));
  
  return new Promise((resolve) => {
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      resolve(new Response(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="invoice-${invoice.invoice_number}.pdf"`,
        },
      }));
    });
    
    doc.fontSize(20).text('Invoice', 50, 50);
    doc.fontSize(12).text(`Invoice #${invoice.invoice_number}`);
    // ... add more content
    doc.end();
  });
});
```

## Data Structure

The application uses Supabase's KV store for data. Here's the key structure:

- `profile:{userId}` - User profiles
- `service:{userId}:{serviceId}` - Client services
- `ticket:{userId}:{ticketId}` - Support tickets
- `ticket_reply:{ticketId}:{replyId}` - Ticket replies
- `invoice:{userId}:{invoiceId}` - Invoices
- `notification:{userId}:{notificationId}` - User notifications
- `product:{productId}` - Product catalog
- `activity:{timestamp}` - Activity log

## Security Considerations

⚠️ **IMPORTANT**: This is a prototype/demo application. Before deploying to production:

1. **Enable Row Level Security (RLS)** on all data access
2. **Validate all user inputs** server-side
3. **Implement rate limiting** on API endpoints
4. **Add CSRF protection** for form submissions
5. **Set up proper CORS** policies
6. **Use HTTPS only** in production
7. **Implement proper session management**
8. **Add audit logging** for sensitive actions
9. **Review data retention** policies (GDPR compliance)
10. **Set up backup** and disaster recovery

## Customization

### Adding New Service Types

1. Add to product catalog in seed data
2. Update category filters in `ClientProducts.tsx`
3. Add custom fields to service data structure if needed

### Adding New Ticket Categories

Update the category dropdown in `CreateTicketModal.tsx`:

```typescript
<option value="your-category">Your Category</option>
```

### Customizing Invoice Tax Calculation

Update the invoice creation logic in `/supabase/functions/server/index.tsx`:

```typescript
const taxRate = 0.10; // 10% tax
const tax = subtotal * taxRate;
const total = subtotal + tax;
```

### Adding SLA Fields to Tickets

1. Add SLA fields to ticket data structure
2. Update `CreateTicketModal.tsx` to include SLA options
3. Add SLA countdown/overdue indicators in ticket views

## Troubleshooting

### Issue: "Unauthorized" errors
- Check that you're logged in
- Verify the session token is being sent in requests
- Check user role permissions

### Issue: Data not loading
- Check browser console for errors
- Verify Supabase connection is working
- Check that seed data was loaded

### Issue: "Failed to fetch" errors
- Check that the Supabase Edge Function is deployed
- Verify CORS is configured correctly
- Check network tab for endpoint URLs

### Issue: File uploads not working
- Verify storage bucket exists in Supabase
- Check bucket permissions
- Ensure file size limits are not exceeded

## Next Steps

**Immediate Enhancements:**
- Add canned responses for tickets
- Implement ticket assignment to staff
- Add internal notes to tickets (staff only)
- Create invoice templates
- Add credit note support
- Implement service usage tracking

**Future Features:**
- Multi-agency/workspace support
- Live chat integration
- Knowledge base
- API access for clients
- Mobile app
- Two-factor authentication
- Advanced reporting and analytics

## Support

For issues or questions:
1. Check this README
2. Review the code comments
3. Check Supabase documentation
4. Review browser console for errors

## License

This is a demo application built with Figma Make.
