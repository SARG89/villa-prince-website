// Removed motion to fix CSP issue
import { useState } from 'react';
import { Calculator } from 'lucide-react';

interface PriceCalculatorProps {
  onBookNow?: (data: { 
    nights: number; 
    guests: number;
    addOns: {
      breakfast: boolean;
      shuttle: boolean;
      bbq: boolean;
      laundry: boolean;
      grocery: boolean;
    }
  }) => void;
}

function AddonCheckbox({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      {/* Outer 1px buffer prevents border/outline being shaved */}
      <span
        className="shrink-0 p-[1px] rounded-[3px] overflow-visible"
        onClick={(e) => {
          e.preventDefault();
          onToggle();
        }}
        role="checkbox"
        aria-checked={checked}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        {/* Actual square box */}
        <span
          className={[
            "flex items-center justify-center",
            "w-[16px] h-[16px]",
            "rounded-[2px]",
            "box-border",
            checked
              ? "bg-[#c9a24d] border border-[#c9a24d]"
              : "bg-transparent border border-white/40",
            // Outline is less likely to be clipped than ring
            "hover:outline hover:outline-2 hover:outline-[#c9a24d]/20",
            "outline-offset-0",
          ].join(" ")}
        >
          {checked && (
            <svg
              viewBox="0 0 24 24"
              className="w-[12px] h-[12px]"
              fill="none"
              stroke="#0b2a28"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </span>
      </span>

      <span className="text-white text-sm leading-none">{children}</span>
    </label>
  );
}

export function PriceCalculator({ onBookNow }: PriceCalculatorProps) {
  const [nights, setNights] = useState(7);
  const [guests, setGuests] = useState(2);
  const [addOns, setAddOns] = useState({
    breakfast: false,
    shuttle: false,
    bbq: false,
    laundry: false,
    grocery: false,
  });

  const basePrice = 75;
  const nightsPrice = nights * basePrice;
  const breakfastPrice = addOns.breakfast ? nights * guests * 8 : 0;
  const shuttlePrice = addOns.shuttle ? 20 : 0;
  const bbqPrice = addOns.bbq ? 30 : 0;
  const laundryPrice = addOns.laundry ? 15 : 0;
  const groceryPrice = addOns.grocery ? 25 : 0;
  const totalPrice = nightsPrice + breakfastPrice + shuttlePrice + bbqPrice + laundryPrice + groceryPrice;

  const sliderPercentage = ((nights - 1) / 29) * 100;

  return (
    <div className="bg-gradient-to-b from-[#12393A] to-[#0A2420] rounded-[16px] p-6 border border-[#C9A45C]/40 shadow-lg overflow-visible">
      {/* Header */}
      <div className="flex items-center gap-2.5 mb-6">
        <Calculator className="w-[18px] h-[18px] text-[#C9A45C]" />
        <h3 className="text-white text-lg font-cormorant font-normal">Price Calculator</h3>
      </div>

      <div className="space-y-5">
        {/* Number of Nights Slider */}
        <div>
          <label className="block text-[#E8E8E8] text-sm mb-3">Number of Nights</label>
          <div className="space-y-2 px-1">
            <input
              type="range"
              min="1"
              max="30"
              value={nights}
              onChange={(e) => setNights(parseInt(e.target.value))}
              className="pc-range w-full"
              style={{
                ["--pc-gold"]: "#C9A45C",
                ["--pc-fill"]: `${sliderPercentage}%`
              } as React.CSSProperties}
              aria-label="Number of nights"
            />
            <div className="text-white text-sm font-medium">{nights} {nights === 1 ? 'night' : 'nights'}</div>
          </div>
        </div>

        {/* Number of Guests */}
        <div>
          <label className="block text-[#E8E8E8] text-sm mb-2">Number of Guests</label>
          <div className="relative">
            <select
              value={guests}
              onChange={(e) => setGuests(parseInt(e.target.value))}
              className="w-full px-4 py-3 bg-[#12393A] text-white border border-white/10 rounded-[10px] focus:outline-none focus:border-[#C9A45C] transition-colors appearance-none cursor-pointer"
            >
              <option value="1">1 Guest</option>
              <option value="2">2 Guests</option>
              <option value="3">3 Guests</option>
              <option value="4">4 Guests</option>
              <option value="5">5 Guests</option>
              <option value="6">6 Guests</option>
              <option value="7">7 Guests</option>
              <option value="8">8 Guests</option>
              <option value="9">9 Guests</option>
              <option value="10">10 Guests</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Add-ons - Checkboxes */}
        <div className="space-y-3 pt-1">
          <AddonCheckbox
            checked={addOns.breakfast}
            onToggle={() => setAddOns({ ...addOns, breakfast: !addOns.breakfast })}
          >
            Include Full Breakfast (+$8/person/night)
          </AddonCheckbox>

          <AddonCheckbox
            checked={addOns.shuttle}
            onToggle={() => setAddOns({ ...addOns, shuttle: !addOns.shuttle })}
          >
            Include Airport Shuttle (+$20)
          </AddonCheckbox>

          <AddonCheckbox
            checked={addOns.bbq}
            onToggle={() => setAddOns({ ...addOns, bbq: !addOns.bbq })}
          >
            Include BBQ (+$30)
          </AddonCheckbox>

          <AddonCheckbox
            checked={addOns.laundry}
            onToggle={() => setAddOns({ ...addOns, laundry: !addOns.laundry })}
          >
            Include Laundry (+$15)
          </AddonCheckbox>

          <AddonCheckbox
            checked={addOns.grocery}
            onToggle={() => setAddOns({ ...addOns, grocery: !addOns.grocery })}
          >
            Include Grocery (+$25)
          </AddonCheckbox>
        </div>

        {/* Price Breakdown */}
        <div className="pt-4 border-t border-white/10 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[#E8E8E8]/80">Base ({nights} {nights === 1 ? 'night' : 'nights'})</span>
            <span className="text-[#E8E8E8]/80">${nightsPrice}</span>
          </div>
          {addOns.breakfast && (
            <div className="flex justify-between text-sm">
              <span className="text-[#E8E8E8]/80">Breakfast</span>
              <span className="text-[#E8E8E8]/80">${breakfastPrice}</span>
            </div>
          )}
          {addOns.shuttle && (
            <div className="flex justify-between text-sm">
              <span className="text-[#E8E8E8]/80">Airport Shuttle</span>
              <span className="text-[#E8E8E8]/80">${shuttlePrice}</span>
            </div>
          )}
          {addOns.bbq && (
            <div className="flex justify-between text-sm">
              <span className="text-[#E8E8E8]/80">BBQ</span>
              <span className="text-[#E8E8E8]/80">${bbqPrice}</span>
            </div>
          )}
          {addOns.laundry && (
            <div className="flex justify-between text-sm">
              <span className="text-[#E8E8E8]/80">Laundry</span>
              <span className="text-[#E8E8E8]/80">${laundryPrice}</span>
            </div>
          )}
          {addOns.grocery && (
            <div className="flex justify-between text-sm">
              <span className="text-[#E8E8E8]/80">Grocery</span>
              <span className="text-[#E8E8E8]/80">${groceryPrice}</span>
            </div>
          )}
        </div>

        {/* Total */}
        <div className="flex justify-between items-center pt-3 border-t border-white/10">
          <span className="text-white text-base font-semibold">Total</span>
          <span className="text-[#C9A45C] text-xl font-semibold">${totalPrice}</span>
        </div>

        {/* Book Now Button */}
        <button
          type="button"
          className="w-full bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] hover:from-[#12393A] hover:to-[#0E2F2B] text-white py-3.5 rounded-full font-medium transition-all border border-[#C9A45C]/30 shadow-lg"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('🎯 Calculator Book Now clicked', { nights, guests, addOns });
            if (onBookNow) {
              onBookNow({ nights, guests, addOns });
              console.log('✅ onBookNow called successfully');
            } else {
              console.error('❌ onBookNow is undefined');
            }
          }}
        >
          Book Now
        </button>
      </div>
    </div>
  );
}