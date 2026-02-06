/**
 * SEED DATA SCRIPT
 * 
 * This script creates initial demo data for the client portal.
 * Run this once to populate the database with sample clients, services, tickets, etc.
 * 
 * To use this data, you'll need to manually create these users in Supabase Auth:
 * 1. admin@demo.com / admin123 (role: admin)
 * 2. client@demo.com / client123 (role: client)
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

async function seed() {
  console.log('Starting seed...');

  // Create admin user
  const { data: adminData, error: adminError } = await supabase.auth.admin.createUser({
    email: 'admin@demo.com',
    password: 'admin123',
    email_confirm: true,
    user_metadata: { contact_name: 'Admin User' },
  });

  if (adminError && !adminError.message.includes('already registered')) {
    console.error('Error creating admin:', adminError);
  } else if (adminData.user) {
    await kv.set(`profile:${adminData.user.id}`, {
      user_id: adminData.user.id,
      email: 'admin@demo.com',
      contact_name: 'Admin User',
      role: 'admin',
      created_at: new Date().toISOString(),
    });
    console.log('✓ Admin user created');
  }

  // Create client user
  const { data: clientData, error: clientError } = await supabase.auth.admin.createUser({
    email: 'client@demo.com',
    password: 'client123',
    email_confirm: true,
    user_metadata: { company_name: 'Acme Corp', contact_name: 'John Smith' },
  });

  if (clientError && !clientError.message.includes('already registered')) {
    console.error('Error creating client:', clientError);
  } else if (clientData.user) {
    const clientId = clientData.user.id;

    await kv.set(`profile:${clientId}`, {
      user_id: clientId,
      email: 'client@demo.com',
      company_name: 'Acme Corp',
      contact_name: 'John Smith',
      phone: '555-0123',
      billing_address: '123 Main Street',
      city: 'San Francisco',
      state: 'CA',
      zip: '94102',
      country: 'USA',
      role: 'client',
      created_at: new Date().toISOString(),
    });
    console.log('✓ Client user created');

    // Create services for client
    const services = [
      {
        id: '1',
        service_name: 'Web Hosting - Pro Plan',
        description: 'Professional web hosting with 50GB storage',
        status: 'active',
        renewal_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
        price: 29.99,
        domains: ['acmecorp.com', 'www.acmecorp.com'],
        features: ['50GB SSD Storage', '99.9% Uptime SLA', 'Free SSL Certificate', '24/7 Support'],
      },
      {
        id: '2',
        service_name: 'Email Hosting',
        description: '10 Professional email accounts',
        status: 'active',
        renewal_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        price: 9.99,
        features: ['10 Email Accounts', '25GB Storage per Account', 'Spam Protection'],
      },
      {
        id: '3',
        service_name: 'Domain Registration',
        description: 'acmecorp.com annual registration',
        status: 'active',
        renewal_date: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString(),
        price: 12.99,
        domains: ['acmecorp.com'],
        features: ['WHOIS Privacy', 'Auto-Renewal', 'Free DNS Management'],
      },
    ];

    for (const service of services) {
      await kv.set(`service:${clientId}:${service.id}`, service);
    }
    console.log(`✓ Created ${services.length} services`);

    // Create tickets
    const tickets = [
      {
        id: '1001',
        ticket_number: 'TKT-001001',
        user_id: clientId,
        subject: 'Email not receiving messages',
        message: 'I am not receiving emails to john@acmecorp.com. Can you help check?',
        status: 'open',
        priority: 'high',
        category: 'email',
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        unread_replies: 1,
      },
      {
        id: '1002',
        ticket_number: 'TKT-001002',
        user_id: clientId,
        subject: 'Request for SSL certificate renewal',
        message: 'Our SSL certificate is expiring soon. Please renew it.',
        status: 'resolved',
        priority: 'medium',
        category: 'hosting',
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        unread_replies: 0,
      },
    ];

    for (const ticket of tickets) {
      await kv.set(`ticket:${clientId}:${ticket.id}`, ticket);
    }
    console.log(`✓ Created ${tickets.length} tickets`);

    // Create invoices
    const invoices = [
      {
        id: '2001',
        invoice_number: 'INV-2001',
        user_id: clientId,
        status: 'paid',
        total: 52.97,
        subtotal: 52.97,
        tax: 0,
        due_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        paid_date: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        items: [
          { description: 'Web Hosting - Pro Plan (Monthly)', quantity: 1, unit_price: 29.99, total: 29.99 },
          { description: 'Email Hosting (10 accounts)', quantity: 1, unit_price: 9.99, total: 9.99 },
          { description: 'Domain Registration', quantity: 1, unit_price: 12.99, total: 12.99 },
        ],
      },
      {
        id: '2002',
        invoice_number: 'INV-2002',
        user_id: clientId,
        status: 'unpaid',
        total: 39.98,
        subtotal: 39.98,
        tax: 0,
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        items: [
          { description: 'Web Hosting - Pro Plan (Monthly)', quantity: 1, unit_price: 29.99, total: 29.99 },
          { description: 'Email Hosting (10 accounts)', quantity: 1, unit_price: 9.99, total: 9.99 },
        ],
      },
    ];

    for (const invoice of invoices) {
      await kv.set(`invoice:${clientId}:${invoice.id}`, invoice);
    }
    console.log(`✓ Created ${invoices.length} invoices`);

    // Create notifications
    const notifications = [
      {
        id: '1',
        message: 'Your Email Hosting service will renew in 10 days',
        type: 'renewal',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: '2',
        message: 'New reply on ticket #TKT-001001',
        type: 'ticket',
        created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      },
    ];

    for (const notification of notifications) {
      await kv.set(`notification:${clientId}:${notification.id}`, notification);
    }
    console.log(`✓ Created ${notifications.length} notifications`);
  }

  // Create products
  const products = [
    {
      id: '1',
      name: 'SEO Optimization Package',
      description: 'Complete SEO audit and optimization service',
      price: 299,
      billing_period: 'one-time',
      category: 'Marketing & SEO',
      features: [
        'Keyword research and analysis',
        'On-page SEO optimization',
        'Meta tags optimization',
        'XML sitemap creation',
        'Google Search Console setup',
      ],
      is_active: true,
    },
    {
      id: '2',
      name: 'Monthly Website Maintenance',
      description: 'Keep your website updated and secure',
      price: 99,
      billing_period: 'month',
      category: 'Maintenance',
      features: [
        'Weekly security updates',
        'Daily backups',
        'Performance monitoring',
        'Content updates (up to 2 hours/month)',
        'Priority support',
      ],
      is_active: true,
    },
    {
      id: '3',
      name: 'Additional Storage - 50GB',
      description: 'Expand your hosting storage capacity',
      price: 15,
      billing_period: 'month',
      category: 'Hosting Add-ons',
      features: ['50GB SSD Storage', 'Instant activation', 'Scalable'],
      is_active: true,
    },
    {
      id: '4',
      name: 'Premium Email Security',
      description: 'Advanced email protection and filtering',
      price: 19.99,
      billing_period: 'month',
      category: 'Email Add-ons',
      features: [
        'Advanced spam filtering',
        'Malware protection',
        'Email archiving',
        'Encryption',
        'Compliance tools',
      ],
      is_active: true,
    },
    {
      id: '5',
      name: 'SSL Certificate - Wildcard',
      description: 'Secure all subdomains with one certificate',
      price: 149,
      billing_period: 'year',
      category: 'Security',
      features: ['Covers unlimited subdomains', '256-bit encryption', '$1M warranty', 'Green address bar'],
      is_active: true,
    },
  ];

  for (const product of products) {
    await kv.set(`product:${product.id}`, product);
  }
  console.log(`✓ Created ${products.length} products`);

  // Create activities
  const activities = [
    {
      id: `${Date.now()}-1`,
      type: 'ticket_created',
      description: 'New ticket #TKT-001001: Email not receiving messages',
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: `${Date.now()}-2`,
      type: 'invoice_paid',
      description: 'Invoice #INV-2001 marked as paid',
      created_at: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: `${Date.now()}-3`,
      type: 'ticket_resolved',
      description: 'Ticket #TKT-001002 marked as resolved',
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  for (const activity of activities) {
    await kv.set(`activity:${activity.id}`, activity);
  }
  console.log(`✓ Created ${activities.length} activities`);

  console.log('\n✅ Seed completed successfully!');
  console.log('\nYou can now login with:');
  console.log('Admin: admin@demo.com / admin123');
  console.log('Client: client@demo.com / client123');
}

// Run seed if this file is executed directly
if (import.meta.main) {
  seed().catch(console.error);
}
