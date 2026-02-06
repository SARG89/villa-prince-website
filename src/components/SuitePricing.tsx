import React from 'react';
import { Home, Users, DollarSign, Sparkles } from 'lucide-react';

interface SuitePricingProps {
  wingId: string;
  wingName: string;
  individualRoomPrice: number;
  roomCount: number;
}

export function SuitePricing({ wingId, wingName, individualRoomPrice, roomCount }: SuitePricingProps) {
  // Calculate suite pricing (typically a small discount for booking whole wing)
  const fullSuiteNightlyRate = individualRoomPrice * roomCount * 0.95; // 5% discount
  const savingsPerNight = (individualRoomPrice * roomCount) - fullSuiteNightlyRate;

  return (
    <div className="bg-gradient-to-br from-emerald to-emerald/90 rounded-2xl p-6 text-white shadow-xl">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Home className="w-5 h-5 text-gold" />
            <h3 className="text-lg font-semibold">Book the Entire Wing</h3>
          </div>
          <p className="text-white/80 text-sm">
            Perfect for families or groups traveling together
          </p>
        </div>
        <div className="bg-gold text-emerald text-xs font-bold px-3 py-1 rounded-full">
          SAVE 5%
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Individual Rooms */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
          <div className="text-white/70 text-xs font-semibold uppercase mb-2">Per Room</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">${individualRoomPrice}</span>
            <span className="text-white/70">/night</span>
          </div>
          <div className="text-xs text-white/60 mt-1">{roomCount} rooms available</div>
        </div>

        {/* Full Suite */}
        <div className="bg-gold/20 backdrop-blur-sm rounded-xl p-4 border-2 border-gold/50">
          <div className="text-gold text-xs font-semibold uppercase mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Full Suite Rate
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gold">${Math.round(fullSuiteNightlyRate)}</span>
            <span className="text-white/70">/night</span>
          </div>
          <div className="text-xs text-gold/90 mt-1">All {roomCount} rooms</div>
        </div>
      </div>

      {/* Savings Breakdown */}
      <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-white/70 mb-1">Capacity</div>
            <div className="font-semibold flex items-center gap-1">
              <Users className="w-4 h-4" />
              Up to {roomCount * 2} guests
            </div>
          </div>
          <div>
            <div className="text-white/70 mb-1">You Save</div>
            <div className="font-semibold flex items-center gap-1 text-gold">
              <DollarSign className="w-4 h-4" />
              ${Math.round(savingsPerNight)}/night
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/20">
        <p className="text-xs text-white/70">
          <strong>Suite includes:</strong> All {roomCount} private rooms in {wingName}, shared common areas, and exclusive access to the wing's facilities
        </p>
      </div>
    </div>
  );
}
