import { useState } from 'react';
// Removed motion to fix CSP issue
import { CreditCard, Wallet, DollarSign, Check } from 'lucide-react';

type PaymentMethod = 'ecocash' | 'onemoney' | 'card' | 'cash';

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
  onPhoneChange?: (phone: string) => void;
  phone?: string;
  totalAmount: number;
}

export function PaymentMethodSelector({
  selectedMethod,
  onSelect,
  onPhoneChange,
  phone = '',
  totalAmount,
}: PaymentMethodSelectorProps) {
  const paymentMethods = [
    {
      id: 'ecocash' as PaymentMethod,
      name: 'EcoCash',
      description: 'Instant mobile payment',
      icon: Wallet,
      gradient: 'from-orange-500 to-orange-600',
      hoverGradient: 'group-hover:from-orange-400 group-hover:to-orange-500',
      badge: 'Most Popular',
      badgeColor: 'bg-gradient-to-r from-[#C9A45C] to-[#B8934D]',
      requiresPhone: true,
      features: ['Instant confirmation', 'Secure transaction', 'No fees'],
    },
    {
      id: 'onemoney' as PaymentMethod,
      name: 'OneMoney',
      description: 'Fast mobile payment',
      icon: Wallet,
      gradient: 'from-blue-500 to-blue-600',
      hoverGradient: 'group-hover:from-blue-400 group-hover:to-blue-500',
      badgeColor: 'bg-blue-100',
      requiresPhone: true,
      features: ['Instant confirmation', 'Safe & secure', 'Easy process'],
    },
    {
      id: 'card' as PaymentMethod,
      name: 'Visa/Mastercard',
      description: 'Debit or credit card',
      icon: CreditCard,
      gradient: 'from-emerald-500 to-emerald-600',
      hoverGradient: 'group-hover:from-emerald-400 group-hover:to-emerald-500',
      badgeColor: 'bg-emerald-100',
      features: ['Globally accepted', 'Secure encryption', 'Instant booking'],
    },
    {
      id: 'cash' as PaymentMethod,
      name: 'Pay at Property',
      description: 'Cash upon arrival',
      icon: DollarSign,
      gradient: 'from-amber-500 to-amber-600',
      hoverGradient: 'group-hover:from-amber-400 group-hover:to-amber-500',
      badge: 'No Upfront Payment',
      badgeColor: 'bg-amber-100',
      features: ['Pay on arrival', 'USD or ZWL accepted', 'Flexible payment'],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Premium Header - REMOVED: Already shown in PaymentModal */}
      {/* Total Amount Display */}
      <div className="w-full bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-2xl p-4 border border-[#C9A45C]/20">
        <div className="text-xs text-[#7A7A7A] uppercase tracking-wider mb-1">Total Amount</div>
        <div className="text-3xl font-cormorant font-bold text-[#C9A45C]">${totalAmount.toFixed(2)}</div>
      </div>

      {/* Payment Method Cards */}
      <div className="grid gap-4">
        {paymentMethods.map((method, index) => {
          const Icon = method.icon;
          const isSelected = selectedMethod === method.id;

          return (
            <div key={method.id}>
              <button
                onClick={() => onSelect(method.id)}
                className={`group w-full p-5 rounded-2xl border-2 transition-all duration-300 text-left relative overflow-hidden ${
                  isSelected
                    ? 'border-[#C9A45C] bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] shadow-luxury-lg scale-[1.02]'
                    : 'border-gray-200 bg-white hover:border-[#C9A45C]/50 hover:shadow-lg'
                }`}
              >
                {/* Selection indicator overlay */}
                {isSelected && (
                  <div
                    className="absolute inset-0 bg-gradient-to-br from-[#C9A45C]/5 to-transparent pointer-events-none"
                  />
                )}

                {/* Badge */}
                {method.badge && (
                  <div
                    className="absolute -top-2 -right-2 z-10"
                  >
                    <span className={`${method.badgeColor} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1`}>
                      <Check className="w-3 h-3" />
                      {method.badge}
                    </span>
                  </div>
                )}

                <div className="relative z-10 flex items-start gap-4">
                  {/* Icon */}
                  <div
                    className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${method.gradient} ${method.hoverGradient} flex items-center justify-center flex-shrink-0 shadow-lg transition-all`}
                  >
                    <Icon className="w-7 h-7 text-white" strokeWidth={2} />
                    {isSelected && (
                      <div
                        className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center shadow-lg"
                      >
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-xl font-semibold text-[#2A2A2A] font-cormorant">{method.name}</h4>
                    </div>
                    <p className="text-sm text-[#7A7A7A] mb-3">{method.description}</p>
                    
                    {/* Features */}
                    <div className="flex flex-wrap gap-2">
                      {method.features.map((feature, i) => (
                        <span
                          key={i}
                          className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                            isSelected 
                              ? 'bg-[#C9A45C]/10 text-[#C9A45C] border border-[#C9A45C]/20' 
                              : 'bg-gray-100 text-[#7A7A7A]'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Selection checkmark */}
                  {isSelected && (
                    <div
                      className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-full flex items-center justify-center shadow-lg"
                    >
                      <Check className="w-5 h-5 text-white" strokeWidth={3} />
                    </div>
                  )}
                </div>
              </button>

              {/* Phone input for mobile money - Enhanced */}
              {isSelected && method.requiresPhone && (
                <div className="overflow-hidden">
                  <div className="mt-4 pl-4 pr-4">
                    <div className="bg-white rounded-xl border-2 border-[#C9A45C]/20 p-4">
                      <label className="block text-sm font-semibold text-[#2A2A2A] mb-3 flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-[#C9A45C]" />
                        Mobile Number
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => onPhoneChange?.(e.target.value)}
                          placeholder="07XXXXXXXX or 2637XXXXXXXX"
                          className="w-full pl-4 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/20 transition-all text-[#2A2A2A] placeholder:text-[#7A7A7A]/50"
                        />
                      </div>
                      <div className="mt-3 flex items-start gap-2 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-3 border border-blue-100">
                        <Check className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-900 leading-relaxed">
                          You'll receive a payment prompt on your {method.name} number. Approve it to complete your booking instantly.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cash payment info - Enhanced */}
              {isSelected && method.id === 'cash' && (
                <div className="overflow-hidden">
                  <div className="mt-4 pl-4 pr-4">
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-5">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0">
                          <DollarSign className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-[#2A2A2A] mb-1">Payment at Check-in</h4>
                          <p className="text-sm text-[#7A7A7A]">No upfront payment required</p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-[#2A2A2A]">
                        <div className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span>Pay <strong className="text-[#C9A45C]">${totalAmount.toFixed(2)}</strong> upon arrival at Villa Prince</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span>Both USD and ZWL accepted at prevailing rate</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span>Your booking is confirmed - no deposit needed</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Security Trust Badges - Premium */}
      <div
        className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6 border-t-2 border-gray-100"
      >
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
            <Check className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs text-[#7A7A7A]">Secured by</p>
            <p className="text-sm font-semibold text-[#2A2A2A]">256-bit SSL Encryption</p>
          </div>
        </div>
        <div className="hidden sm:block w-px h-8 bg-gray-200" />
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-xl flex items-center justify-center shadow-lg">
            <Check className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs text-[#7A7A7A]">Powered by</p>
            <p className="text-sm font-semibold text-[#2A2A2A]">Paynow Zimbabwe</p>
          </div>
        </div>
        <div className="hidden sm:block w-px h-8 bg-gray-200" />
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <Check className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs text-[#7A7A7A]">Confirmation in</p>
            <p className="text-sm font-semibold text-[#2A2A2A]">Under 60 seconds</p>
          </div>
        </div>
      </div>
    </div>
  );
}