import * as React from 'react';
import { useState } from 'react'; // ✅ FIGMA-SAFE: Direct import
import { Mail, Phone, MapPin, Clock, Send, MessageCircle, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { tenantFetchJson } from '../utils/tenantApi';

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export function ContactUs() {
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      // ✅ Send to backend for email notification
      const response = await tenantFetchJson<{ success: boolean; message?: string }>(
        '/villa/contact',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        }
      );
      
      if (response.success) {
        setSubmitStatus('success');
        setFormData({
          name: '',
          email: '',
          phone: '',
          subject: '',
          message: ''
        });

        // Reset success message after 5 seconds
        setTimeout(() => setSubmitStatus('idle'), 5000);
      } else {
        throw new Error(response.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsApp = () => {
    const message = encodeURIComponent('Hello! I would like to inquire about Villa Prince.');
    window.open(`https://wa.me/263787718449?text=${message}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF8F4] via-white to-[#FAF8F4] pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-serif text-[#0E2F2B] mb-6">
            Get in <span className="text-[#C9A45C]">Touch</span>
          </h1>
          <p className="text-xl text-[#5A5A5A] max-w-3xl mx-auto leading-relaxed">
            Whether you have questions about our rooms, amenities, or would like to plan your perfect stay, 
            we're here to help make your Villa Prince experience unforgettable.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          {/* Contact Information Cards */}
          <div className="space-y-6">
            {/* Phone Card */}
            <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#C9A45C]/20">
              <div className="w-16 h-16 bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] rounded-full flex items-center justify-center mb-6">
                <Phone className="w-8 h-8 text-[#C9A45C]" />
              </div>
              <h3 className="text-2xl font-serif text-[#0E2F2B] mb-4">Phone</h3>
              <a 
                href="tel:+263787718449" 
                className="text-lg text-[#5A5A5A] hover:text-[#C9A45C] transition-colors block mb-2"
              >
                +263 78 771 8449
              </a>
              <p className="text-sm text-[#8A8A8A]">Available 24/7 for reservations</p>
            </div>

            {/* Email Card */}
            <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#C9A45C]/20">
              <div className="w-16 h-16 bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] rounded-full flex items-center justify-center mb-6">
                <Mail className="w-8 h-8 text-[#C9A45C]" />
              </div>
              <h3 className="text-2xl font-serif text-[#0E2F2B] mb-4">Email</h3>
              <a 
                href="mailto:info@villaprince.co.zw" 
                className="text-lg text-[#5A5A5A] hover:text-[#C9A45C] transition-colors block mb-2 break-all"
              >
                info@villaprince.co.zw
              </a>
              <p className="text-sm text-[#8A8A8A]">We'll respond within 24 hours</p>
            </div>

            {/* WhatsApp Card */}
            <div className="bg-gradient-to-br from-[#25D366] to-[#128C7E] rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer group"
              onClick={handleWhatsApp}
            >
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <MessageCircle className="w-8 h-8 text-[#25D366]" />
              </div>
              <h3 className="text-2xl font-serif text-white mb-4">WhatsApp</h3>
              <p className="text-lg text-white/90 mb-2">
                +263 78 771 8449
              </p>
              <p className="text-sm text-white/70">Instant messaging available</p>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#C9A45C]/20">
              {/* Form Header */}
              <div className="bg-gradient-to-r from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] p-8 text-center">
                <h2 className="text-3xl font-serif text-white mb-3">Send Us a Message</h2>
                <p className="text-[#C9A45C]/90">Fill out the form below and we'll get back to you shortly</p>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                {/* Name & Email Row */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-[#2A2A2A] mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-0 transition-colors text-[#2A2A2A] placeholder-gray-400"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-[#2A2A2A] mb-2">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-0 transition-colors text-[#2A2A2A] placeholder-gray-400"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                {/* Phone & Subject Row */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-[#2A2A2A] mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-0 transition-colors text-[#2A2A2A] placeholder-gray-400"
                      placeholder="+263 XX XXX XXXX"
                    />
                  </div>

                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium text-[#2A2A2A] mb-2">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-0 transition-colors text-[#2A2A2A] bg-white"
                    >
                      <option value="">Select a subject</option>
                      <option value="booking">Booking Inquiry</option>
                      <option value="general">General Question</option>
                      <option value="amenities">Amenities & Services</option>
                      <option value="special-request">Special Request</option>
                      <option value="feedback">Feedback</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-[#2A2A2A] mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={6}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-0 transition-colors text-[#2A2A2A] placeholder-gray-400 resize-none"
                    placeholder="Tell us how we can help you..."
                  />
                </div>

                {/* Submit Status Messages */}
                {submitStatus === 'success' && (
                  <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <p className="text-sm">Thank you! Your message has been sent successfully. We'll be in touch soon.</p>
                  </div>
                )}

                {submitStatus === 'error' && (
                  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-800">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p className="text-sm">Sorry, there was an error sending your message. Please try again or contact us directly.</p>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white py-4 px-8 rounded-xl font-medium text-lg hover:from-[#12393A] hover:to-[#0E2F2B] transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
                      <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>

                <p className="text-sm text-center text-[#8A8A8A]">
                  By submitting this form, you agree to our privacy policy and terms of service.
                </p>
              </form>
            </div>
          </div>
        </div>

        {/* Location, Hours & Booking.com Cards - Below Main Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          {/* Location Card */}
          <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#C9A45C]/20">
            <div className="w-16 h-16 bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] rounded-full flex items-center justify-center mb-6">
              <MapPin className="w-8 h-8 text-[#C9A45C]" />
            </div>
            <h3 className="text-2xl font-serif text-[#0E2F2B] mb-4">Location</h3>
            <p className="text-lg text-[#5A5A5A] mb-2">
              123 Luxury Lane, Harare
            </p>
            <p className="text-lg text-[#5A5A5A] mb-2">
              Zimbabwe
            </p>
            <p className="text-sm text-[#8A8A8A]">15 minutes from city center</p>
          </div>

          {/* Hours Card */}
          <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#C9A45C]/20">
            <div className="w-16 h-16 bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] rounded-full flex items-center justify-center mb-6">
              <Clock className="w-8 h-8 text-[#C9A45C]" />
            </div>
            <h3 className="text-2xl font-serif text-[#0E2F2B] mb-4">Reception Hours</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-[#5A5A5A]">
                <span>Check-in:</span>
                <span className="font-medium">2:00 PM</span>
              </div>
              <div className="flex justify-between text-[#5A5A5A]">
                <span>Check-out:</span>
                <span className="font-medium">11:00 AM</span>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-[#8A8A8A]">24/7 support available</p>
              </div>
            </div>
          </div>

          {/* Booking.com Card */}
          <div 
            className="bg-gradient-to-br from-[#003580] to-[#00224F] rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer group"
            onClick={() => window.open('https://www.booking.com', '_blank')}
          >
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
              <ExternalLink className="w-8 h-8 text-[#003580]" />
            </div>
            <h3 className="text-2xl font-serif text-white mb-4">Book on Booking.com</h3>
            <p className="text-lg text-white/90 mb-2">
              Reserve your room
            </p>
            <p className="text-sm text-white/70">View availability & best rates</p>
          </div>
        </div>

        {/* Map Section */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#C9A45C]/20">
          <div className="bg-gradient-to-r from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] p-6 text-center">
            <h2 className="text-3xl font-serif text-white mb-2">Find Us</h2>
            <p className="text-[#C9A45C]/90">Located in the heart of Harare, Zimbabwe</p>
          </div>
          <div className="relative w-full h-[500px]">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3798.0745747772564!2d31.0472!3d-17.8252!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTfCsDQ5JzMwLjciUyAzMcKwMDInNTAuMCJF!5e0!3m2!1sen!2szw!4v1234567890"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Additional Info Banner */}
        <div className="mt-8 bg-gradient-to-r from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] rounded-2xl p-12 text-center shadow-2xl">
          <h3 className="text-3xl font-serif text-white mb-4">
            Have Questions?
          </h3>
          <p className="text-xl text-[#C9A45C]/90 mb-8 max-w-2xl mx-auto">
            Our dedicated team is here to assist you 24/7. Whether you need help with bookings, 
            special requests, or general inquiries, we're just a call or message away.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="tel:+263787718449"
              className="px-8 py-3 bg-[#C9A45C] text-white font-medium rounded-xl hover:bg-[#B8944D] transition-all duration-300 shadow-lg hover:shadow-xl flex items-center gap-2"
            >
              <Phone className="w-5 h-5" />
              Call Now
            </a>
            <button
              onClick={handleWhatsApp}
              className="px-8 py-3 bg-[#25D366] text-white font-medium rounded-xl hover:bg-[#128C7E] transition-all duration-300 shadow-lg hover:shadow-xl flex items-center gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              WhatsApp Us
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}