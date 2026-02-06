import React from 'react';
import { Smartphone, CreditCard, DollarSign, Shield } from 'lucide-react';

export function PaymentMethodsInfo() {
  const methods = [
    {
      icon: Smartphone,
      name: 'Mobile Money',
      details: ['EcoCash', 'OneMoney'],
      color: 'bg-orange-500',
      description: 'Instant payment via mobile',
    },
    {
      icon: CreditCard,
      name: 'Card Payment',
      details: ['Visa', 'Mastercard'],
      color: 'bg-emerald-600',
      description: 'Secure online payment',
    },
    {
      icon: DollarSign,
      name: 'Pay at Property',
      details: ['USD', 'ZWL'],
      color: 'bg-amber-600',
      description: 'Cash on arrival',
    },
  ];

  return (
    <div className="bg-ivory rounded-2xl p-8 border border-warm-grey/10">
      <div className="text-center mb-6">
        <h3 className="text-2xl font-cormorant font-semibold text-charcoal mb-2">
          Flexible Payment Options
        </h3>
        <p className="text-warm-grey">
          Choose the payment method that works best for you
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-6">
        {methods.map((method) => {
          const Icon = method.icon;
          return (
            <div
              key={method.name}
              className="bg-white rounded-xl p-6 text-center border border-warm-grey/10 hover:shadow-lg transition-shadow"
            >
              <div className={`${method.color} w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4`}>
                <Icon className="w-8 h-8 text-white" />
              </div>
              <h4 className="font-semibold text-charcoal mb-2">{method.name}</h4>
              <div className="flex gap-2 justify-center mb-2 flex-wrap">
                {method.details.map((detail) => (
                  <span
                    key={detail}
                    className="text-xs bg-warm-grey/10 text-warm-grey px-3 py-1 rounded-full"
                  >
                    {detail}
                  </span>
                ))}
              </div>
              <p className="text-sm text-warm-grey">{method.description}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl p-4 border border-emerald/20">
        <div className="flex items-center justify-center gap-2">
          <Shield className="w-5 h-5 text-emerald" />
          <p className="text-sm text-warm-grey">
            All payments are <strong className="text-charcoal">secure and encrypted</strong> via Paynow Zimbabwe
          </p>
        </div>
      </div>
    </div>
  );
}
