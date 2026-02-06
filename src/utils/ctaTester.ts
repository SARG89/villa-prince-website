/**
 * CTA Testing Utility - Automated CTA verification
 * 
 * Run this in browser console to quickly verify all CTAs are present
 * Usage: Open browser console and paste this code, then run testAllCTAs()
 */

interface CTATest {
  name: string;
  selector: string;
  expectedBehavior: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
}

const ctaTests: CTATest[] = [
  // NAVIGATION
  {
    name: 'Logo Link',
    selector: 'a[href="/"]',
    expectedBehavior: 'Navigate to homepage',
    priority: 'P1'
  },
  {
    name: 'Book Now Button (Nav)',
    selector: 'button:contains("Book Now"), a:contains("Book Now")',
    expectedBehavior: 'Open booking widget',
    priority: 'P0'
  },
  {
    name: 'Mobile Menu Toggle',
    selector: 'button[aria-label*="menu"], button[aria-label*="Menu"]',
    expectedBehavior: 'Open mobile menu',
    priority: 'P1'
  },
  
  // BOOKING WIDGET
  {
    name: 'Booking Widget Close Button',
    selector: '[role="dialog"] button[aria-label*="close"], [role="dialog"] button[aria-label*="Close"]',
    expectedBehavior: 'Close modal',
    priority: 'P0'
  },
  {
    name: 'Check Availability Button',
    selector: 'button:contains("Check Availability"), button:contains("Book Now")',
    expectedBehavior: 'Submit booking form',
    priority: 'P0'
  },
  
  // ADMIN PANEL
  {
    name: 'Admin Login Button',
    selector: 'button:contains("Login"), button[type="submit"]',
    expectedBehavior: 'Authenticate admin',
    priority: 'P0'
  },
  
  // CONTACT
  {
    name: 'Contact Form Submit',
    selector: 'button:contains("Send Message"), button:contains("Send")',
    expectedBehavior: 'Submit contact form',
    priority: 'P1'
  },
  {
    name: 'WhatsApp Widget',
    selector: 'a[href*="wa.me"], a[href*="whatsapp"]',
    expectedBehavior: 'Open WhatsApp',
    priority: 'P1'
  },
  
  // GUEST DASHBOARD
  {
    name: 'View Booking Details',
    selector: 'button:contains("View Details")',
    expectedBehavior: 'Show booking details',
    priority: 'P1'
  },
  {
    name: 'Download Invoice',
    selector: 'button:contains("Download"), button:contains("Invoice")',
    expectedBehavior: 'Download PDF',
    priority: 'P1'
  },
];

/**
 * Test if a CTA element exists on the page
 */
export function testCTA(test: CTATest): { passed: boolean; message: string } {
  const elements = document.querySelectorAll(test.selector);
  
  if (elements.length === 0) {
    return {
      passed: false,
      message: `❌ ${test.name} not found (selector: ${test.selector})`
    };
  }
  
  // Check if element is visible
  const firstElement = elements[0] as HTMLElement;
  const isVisible = firstElement.offsetWidth > 0 && firstElement.offsetHeight > 0;
  
  if (!isVisible) {
    return {
      passed: false,
      message: `⚠️ ${test.name} found but not visible (${elements.length} elements)`
    };
  }
  
  return {
    passed: true,
    message: `✅ ${test.name} found and visible (${elements.length} elements)`
  };
}

/**
 * Test all CTAs and generate report
 */
export function testAllCTAs(): void {
  console.log('🎯 Running CTA Tests...\n');
  
  const results = {
    total: 0,
    passed: 0,
    failed: 0,
    warnings: 0,
    byPriority: {
      P0: { passed: 0, failed: 0 },
      P1: { passed: 0, failed: 0 },
      P2: { passed: 0, failed: 0 },
      P3: { passed: 0, failed: 0 },
    }
  };
  
  ctaTests.forEach(test => {
    results.total++;
    const result = testCTA(test);
    
    console.log(`[${test.priority}] ${result.message}`);
    
    if (result.passed) {
      results.passed++;
      results.byPriority[test.priority].passed++;
    } else {
      if (result.message.includes('⚠️')) {
        results.warnings++;
      } else {
        results.failed++;
        results.byPriority[test.priority].failed++;
      }
    }
  });
  
  console.log('\n📊 Test Summary:');
  console.log(`Total Tests: ${results.total}`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`⚠️ Warnings: ${results.warnings}`);
  
  console.log('\n🎯 By Priority:');
  Object.entries(results.byPriority).forEach(([priority, stats]) => {
    console.log(`${priority}: ${stats.passed} passed, ${stats.failed} failed`);
  });
  
  // Critical path check
  const p0Failed = results.byPriority.P0.failed;
  if (p0Failed > 0) {
    console.warn(`\n🚨 WARNING: ${p0Failed} critical (P0) CTAs are broken!`);
    console.warn('DO NOT DEPLOY until P0 CTAs are fixed.');
  } else {
    console.log('\n✅ All critical (P0) CTAs passed!');
  }
  
  const p1Failed = results.byPriority.P1.failed;
  if (p1Failed > 0) {
    console.warn(`\n⚠️ ${p1Failed} high-priority (P1) CTAs are broken.`);
    console.warn('Consider fixing before deployment.');
  }
}

/**
 * Test specific page CTAs
 */
export function testPageCTAs(pageName: string): void {
  console.log(`🎯 Testing ${pageName} CTAs...\n`);
  
  // Define page-specific tests
  const pageTests: Record<string, CTATest[]> = {
    homepage: [
      {
        name: 'Hero Book Now',
        selector: 'button:contains("Book Your Stay")',
        expectedBehavior: 'Open booking widget',
        priority: 'P0'
      },
      {
        name: 'Price Calculator Book Now',
        selector: '.price-calculator button:contains("Book Now")',
        expectedBehavior: 'Open booking widget with data',
        priority: 'P0'
      },
      {
        name: 'Floating Booking Bar',
        selector: '.floating-booking-bar',
        expectedBehavior: 'Show when scrolling',
        priority: 'P1'
      },
    ],
    roomDetail: [
      {
        name: 'Book This Room',
        selector: 'button:contains("Book This Room")',
        expectedBehavior: 'Open booking widget',
        priority: 'P0'
      },
      {
        name: 'Calendar Book Now',
        selector: 'button:contains("Book Now - $")',
        expectedBehavior: 'Open booking with dates',
        priority: 'P0'
      },
    ],
    admin: [
      {
        name: 'Admin Login',
        selector: 'input[type="password"]',
        expectedBehavior: 'Accept password',
        priority: 'P0'
      },
      {
        name: 'Keyboard Shortcuts',
        selector: '[data-shortcut]',
        expectedBehavior: 'Trigger shortcuts',
        priority: 'P1'
      },
    ],
  };
  
  const tests = pageTests[pageName] || [];
  
  if (tests.length === 0) {
    console.warn(`No tests defined for page: ${pageName}`);
    return;
  }
  
  tests.forEach(test => {
    const result = testCTA(test);
    console.log(`[${test.priority}] ${result.message}`);
  });
}

/**
 * Test for broken links
 */
export function testLinks(): void {
  console.log('🔗 Testing all links...\n');
  
  const links = document.querySelectorAll('a[href]');
  let brokenCount = 0;
  let externalCount = 0;
  
  links.forEach((link: HTMLAnchorElement, index) => {
    const href = link.getAttribute('href');
    
    if (!href || href === '#' || href === '') {
      console.warn(`⚠️ Link ${index + 1}: Empty or # href - "${link.textContent?.trim()}"`);
      brokenCount++;
    } else if (href.startsWith('http') || href.startsWith('//')) {
      externalCount++;
    } else if (href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('whatsapp:')) {
      // Valid action links
    } else if (!href.startsWith('/') && !href.startsWith('#')) {
      console.warn(`⚠️ Link ${index + 1}: Potentially broken href - "${href}"`);
      brokenCount++;
    }
  });
  
  console.log(`\n📊 Link Summary:`);
  console.log(`Total Links: ${links.length}`);
  console.log(`External Links: ${externalCount}`);
  console.log(`⚠️ Potentially Broken: ${brokenCount}`);
}

/**
 * Test for buttons without click handlers
 */
export function testButtons(): void {
  console.log('🔘 Testing all buttons...\n');
  
  const buttons = document.querySelectorAll('button, [role="button"]');
  let withoutHandlers = 0;
  
  buttons.forEach((button, index) => {
    const hasOnClick = button.hasAttribute('onclick');
    const hasEventListener = button.getAttribute('data-has-listener') === 'true';
    const isSubmit = (button as HTMLButtonElement).type === 'submit';
    const isDisabled = button.hasAttribute('disabled');
    
    if (!hasOnClick && !hasEventListener && !isSubmit && !isDisabled) {
      const text = button.textContent?.trim() || '(no text)';
      console.warn(`⚠️ Button ${index + 1}: No click handler - "${text}"`);
      withoutHandlers++;
    }
  });
  
  console.log(`\n📊 Button Summary:`);
  console.log(`Total Buttons: ${buttons.length}`);
  console.log(`⚠️ Without Handlers: ${withoutHandlers}`);
}

/**
 * Test modals/dialogs
 */
export function testModals(): void {
  console.log('🪟 Testing modals...\n');
  
  const modals = document.querySelectorAll('[role="dialog"], [role="alertdialog"]');
  
  console.log(`Found ${modals.length} modal(s) on page`);
  
  modals.forEach((modal, index) => {
    const hasCloseButton = modal.querySelector('[aria-label*="close"], [aria-label*="Close"], button[aria-label*="close"]');
    const hasBackdrop = modal.querySelector('[role="presentation"], .modal-backdrop, .overlay');
    
    console.log(`\nModal ${index + 1}:`);
    console.log(hasCloseButton ? '  ✅ Has close button' : '  ❌ Missing close button');
    console.log(hasBackdrop ? '  ✅ Has backdrop' : '  ⚠️ No backdrop detected');
  });
}

/**
 * Comprehensive test suite
 */
export function runFullTest(): void {
  console.clear();
  console.log('🚀 Running Full CTA Test Suite\n');
  console.log('='.repeat(50));
  
  testAllCTAs();
  console.log('\n' + '='.repeat(50));
  
  testLinks();
  console.log('\n' + '='.repeat(50));
  
  testButtons();
  console.log('\n' + '='.repeat(50));
  
  testModals();
  console.log('\n' + '='.repeat(50));
  
  console.log('\n✅ Test suite complete!');
  console.log('Review the output above for any issues.');
}

// Browser console helpers
if (typeof window !== 'undefined') {
  (window as any).testAllCTAs = testAllCTAs;
  (window as any).testPageCTAs = testPageCTAs;
  (window as any).testLinks = testLinks;
  (window as any).testButtons = testButtons;
  (window as any).testModals = testModals;
  (window as any).runFullTest = runFullTest;
  
  console.log('🎯 CTA Testing utilities loaded!');
  console.log('Available commands:');
  console.log('  - testAllCTAs()     // Test all defined CTAs');
  console.log('  - testLinks()       // Check for broken links');
  console.log('  - testButtons()     // Find buttons without handlers');
  console.log('  - testModals()      // Verify modal structure');
  console.log('  - runFullTest()     // Run all tests');
}
