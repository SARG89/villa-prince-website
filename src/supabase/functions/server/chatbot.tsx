/**
 * AI Concierge Chatbot for Villa Prince
 * Handles guest inquiries with Zimbabwe-specific knowledge
 */

export const VILLA_PRINCE_KNOWLEDGE_BASE = `
# Villa Prince - Luxury B&B in Harare, Zimbabwe

## Property Information
- **Name:** Villa Prince
- **Location:** Harare, Zimbabwe
- **Type:** Luxury Bed & Breakfast
- **Phone:** +263 77 123 4567
- **Email:** info@villaprince.co.zw

## Rooms & Pricing
1. **Garden View Wing** - $90/night (5 rooms)
2. **Pool View Wing** - $130/night (4 rooms)
3. **Executive Suite** - $190/night (3 suites)
4. **Presidential Suite** - $280/night (1 suite, sleeps 4)

## Amenities
- Free WiFi throughout property
- Swimming pool
- On-site restaurant
- Bar & lounge
- 24/7 security
- Secure parking
- Airport transfers available ($25)
- Laundry service
- Room service
- Conference facilities

## Check-in / Check-out
- **Check-in:** 2:00 PM
- **Check-out:** 11:00 AM
- **Early check-in:** Available upon request (subject to availability)
- **Late check-out:** $20 for 2pm, $40 for 6pm

## Policies
- **Cancellation:** Free cancellation up to 48 hours before check-in
- **Payment:** USD, ZWL, Visa, Mastercard, Paynow
- **Deposit:** 50% deposit required to confirm booking
- **Children:** Children under 12 stay free (max 2 per room)
- **Pets:** Not allowed
- **Smoking:** Non-smoking property (outdoor areas designated)

## Location & Transport
- **Airport:** 25 minutes from Robert Gabriel Mugabe International Airport
- **City Center:** 15 minutes to Harare CBD
- **Shopping:** 10 minutes to Sam Levy's Village
- **Restaurants:** Walking distance to multiple restaurants

## Things to Do in Harare
1. **National Gallery of Zimbabwe** - Art museum (20 min drive)
2. **Mbare Musika Market** - Traditional market (25 min drive)
3. **Domboshawa Rocks** - Ancient rock formations (45 min drive)
4. **Lion & Cheetah Park** - Wildlife sanctuary (30 min drive)
5. **Mukuvisi Woodlands** - Nature reserve (15 min drive)
6. **Chapungu Sculpture Park** - Shona sculpture garden (20 min drive)

## Recommended Restaurants in Harare
- **Amanzi Restaurant** - Fine dining
- **The Smokehouse Zimbabwe** - Steakhouse
- **Chop Chop Brazilian** - Churrascaria
- **Victoria 22** - International cuisine
- **Gava's Restaurant** - Local Zimbabwean food

## Safety & Travel Tips
- Zimbabwe is generally safe for tourists
- Use registered taxis or hotel transfers
- Credit cards widely accepted in hotels/restaurants
- US Dollars preferred currency
- Tap water not recommended for drinking (bottled water provided)
- Visa on arrival available for most nationalities ($30-$50)

## COVID-19 Protocols
- Proof of vaccination required for entry to Zimbabwe
- Temperature checks at property entrance
- Hand sanitizer stations throughout property
- Enhanced cleaning protocols

## Contact
- **WhatsApp:** +263 77 123 4567
- **Website:** www.villaprince.co.zw
- **Email:** info@villaprince.co.zw
- **24/7 Front Desk:** Always available for assistance
`;

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * Generate AI response using OpenAI-compatible API
 * In production, this would use OpenAI, Anthropic Claude, or similar
 */
export async function generateChatbotResponse(
  userMessage: string,
  conversationHistory: ChatMessage[] = []
): Promise<string> {
  
  // For now, we'll use a simple rule-based system
  // In production, replace this with actual AI API call
  
  const message = userMessage.toLowerCase();
  
  // Check-in/Check-out times
  if (message.includes('check in') || message.includes('check-in') || message.includes('checkin')) {
    return "Check-in time is 2:00 PM and check-out is 11:00 AM. Early check-in and late check-out are available upon request (late check-out: $20 for 2pm, $40 for 6pm). Would you like me to arrange early check-in for your stay?";
  }
  
  if (message.includes('check out') || message.includes('check-out') || message.includes('checkout')) {
    return "Check-out time is 11:00 AM. We offer late check-out for $20 (until 2pm) or $40 (until 6pm), subject to availability. Would you like to request late check-out?";
  }
  
  // Pricing
  if (message.includes('price') || message.includes('cost') || message.includes('rate') || message.includes('how much')) {
    return "Our room rates are:\n\n🌿 **Garden View** - $90/night\n🏊 **Pool View** - $130/night\n✨ **Executive Suite** - $190/night\n👑 **Presidential Suite** - $280/night\n\nAll rates include breakfast and WiFi. Would you like to make a reservation?";
  }
  
  // Amenities
  if (message.includes('wifi') || message.includes('internet')) {
    return "Yes! We have free high-speed WiFi throughout the entire property. The password will be provided at check-in. Is there anything else you'd like to know?";
  }
  
  if (message.includes('pool') || message.includes('swim')) {
    return "Yes, we have a beautiful outdoor swimming pool available for all guests. Pool hours are 6:00 AM - 10:00 PM. Towels are provided. 🏊‍♂️";
  }
  
  if (message.includes('parking')) {
    return "We offer free secure parking for all guests. The parking area is gated and monitored 24/7 by our security team. 🚗";
  }
  
  if (message.includes('breakfast')) {
    return "All room rates include a complimentary full breakfast served from 6:30 AM to 10:00 AM. We offer both continental and cooked breakfast options, including local Zimbabwean dishes. Please let us know of any dietary requirements. 🍳";
  }
  
  // Airport transfer
  if (message.includes('airport') || message.includes('transfer') || message.includes('pickup')) {
    return "We offer airport transfers for $25 each way. The drive from Robert Gabriel Mugabe International Airport takes about 25 minutes. Would you like to arrange a pickup for your arrival? Please provide your flight details. ✈️";
  }
  
  // Location
  if (message.includes('location') || message.includes('where') || message.includes('address')) {
    return "Villa Prince is located in Harare, Zimbabwe - just 15 minutes from the city center and 25 minutes from the airport. We're also close to Sam Levy's Village shopping center (10 min) and surrounded by excellent restaurants. The exact address will be provided after booking confirmation. 📍";
  }
  
  // Payment
  if (message.includes('payment') || message.includes('pay') || message.includes('card') || message.includes('paynow')) {
    return "We accept:\n- 💵 US Dollars (cash)\n- 💳 Visa & Mastercard\n- 📱 Paynow (mobile money)\n- 💰 Zimbabwe Dollars\n\nA 50% deposit is required to confirm your booking, with the balance due at check-in.";
  }
  
  // Cancellation
  if (message.includes('cancel') || message.includes('refund')) {
    return "Our cancellation policy is:\n✅ Free cancellation up to 48 hours before check-in\n❌ Cancellations within 48 hours are non-refundable\n\nWe understand plans change - just let us know as soon as possible and we'll do our best to help!";
  }
  
  // Things to do
  if (message.includes('things to do') || message.includes('activities') || message.includes('tourist') || message.includes('visit') || message.includes('see')) {
    return "Harare has amazing attractions! 🇿🇼\n\n🦁 **Lion & Cheetah Park** (30 min)\n🎨 **National Gallery** (20 min)\n🗿 **Domboshawa Rocks** (45 min)\n🌳 **Mukuvisi Woodlands** (15 min)\n🛍️ **Mbare Market** (25 min)\n\nWe can help arrange tours and transport. What interests you most?";
  }
  
  // Restaurants
  if (message.includes('restaurant') || message.includes('food') || message.includes('eat') || message.includes('dining')) {
    return "Great restaurants nearby:\n\n🍽️ **Amanzi** - Fine dining\n🥩 **The Smokehouse** - Premium steaks\n🇧🇷 **Chop Chop Brazilian** - Churrascaria\n🌍 **Victoria 22** - International\n🇿🇼 **Gava's** - Authentic Zimbabwean\n\nWe also have an on-site restaurant and room service! What type of cuisine do you prefer?";
  }
  
  // Safety
  if (message.includes('safe') || message.includes('safety') || message.includes('secure') || message.includes('security')) {
    return "Your safety is our priority! 🛡️\n\n✅ 24/7 professional security\n✅ Gated property with access control\n✅ Secure parking\n✅ Well-lit premises\n✅ CCTV monitoring\n\nHarare is generally safe for tourists. We recommend using registered taxis or our transfer service for travel around the city.";
  }
  
  // Visa
  if (message.includes('visa') || message.includes('entry') || message.includes('passport')) {
    return "Visa information for Zimbabwe:\n\n📋 Visa on arrival available for most nationalities ($30-$50 USD)\n🛂 Valid passport required (6 months validity)\n💉 Proof of vaccination may be required\n\nPlease check with your embassy for specific requirements based on your nationality. Need help with anything else?";
  }
  
  // Contact
  if (message.includes('contact') || message.includes('phone') || message.includes('call') || message.includes('whatsapp')) {
    return "You can reach us:\n\n📱 **WhatsApp:** +263 77 123 4567\n📞 **Phone:** +263 77 123 4567\n✉️ **Email:** info@villaprince.co.zw\n💬 **Live Chat:** Right here!\n\nOur team is available 24/7. How can we help you today?";
  }
  
  // Booking
  if (message.includes('book') || message.includes('reserve') || message.includes('reservation') || message.includes('availability')) {
    return "I'd love to help you book! 🎉\n\nTo check availability and make a reservation, please:\n1. Click the 'Book Now' button above\n2. Select your dates and room type\n3. Complete the secure booking form\n\nOr I can connect you with our reservations team via WhatsApp (+263 77 123 4567). When would you like to visit?";
  }
  
  // Greetings
  if (message.includes('hello') || message.includes('hi ') || message.includes('hey') || message === 'hi' || message === 'hey') {
    return "Hello! 👋 Welcome to Villa Prince! I'm your AI concierge, here to help with any questions about our luxury B&B in Harare. How can I assist you today?";
  }
  
  if (message.includes('thank') || message.includes('thanks')) {
    return "You're very welcome! 😊 Is there anything else I can help you with? If you'd like to speak with our team directly, we're available 24/7 on WhatsApp at +263 77 123 4567.";
  }
  
  // Default response
  return `I'd be happy to help you with that! 🏨

I can provide information about:
- 🛏️ Rooms & pricing
- 📅 Availability & booking
- 🍳 Amenities & services
- ✈️ Airport transfers
- 🗺️ Things to do in Harare
- 🍽️ Restaurant recommendations
- 📋 Visa & travel information

What would you like to know? Or feel free to call us directly at +263 77 123 4567.`;
}

/**
 * For production use with real AI API:
 */
export async function generateChatbotResponseWithAI(
  userMessage: string,
  conversationHistory: ChatMessage[] = []
): Promise<string> {
  
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  
  if (!OPENAI_API_KEY) {
    // Fall back to rule-based system
    return generateChatbotResponse(userMessage, conversationHistory);
  }
  
  try {
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: `You are a friendly, professional AI concierge for Villa Prince, a luxury bed & breakfast in Harare, Zimbabwe. Use the following knowledge base to answer guest questions accurately and warmly. Always be helpful, concise, and encourage bookings when appropriate. Use emojis sparingly to keep responses friendly.

${VILLA_PRINCE_KNOWLEDGE_BASE}

If you don't know something, offer to connect the guest with the human team via WhatsApp (+263 77 123 4567) or email (info@villaprince.co.zw).`
      },
      ...conversationHistory,
      {
        role: 'user',
        content: userMessage
      }
    ];
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages,
        temperature: 0.7,
        max_tokens: 500
      })
    });
    
    if (!response.ok) {
      throw new Error('OpenAI API error');
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
    
  } catch (error) {
    console.error('AI API error:', error);
    // Fall back to rule-based system
    return generateChatbotResponse(userMessage, conversationHistory);
  }
}
