import { Award, Gift, TrendingUp, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface LoyaltyCardProps {
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  totalStays: number;
  totalSpent: number;
  points: number;
  nextTier?: {
    name: string;
    staysNeeded: number;
  };
}

const TIER_CONFIG = {
  bronze: {
    name: 'Bronze Member',
    color: '#CD7F32',
    gradient: 'from-amber-700 to-amber-900',
    icon: '🥉',
    perks: ['5% discount', 'Welcome drink']
  },
  silver: {
    name: 'Silver Member',
    color: '#C0C0C0',
    gradient: 'from-gray-400 to-gray-600',
    icon: '🥈',
    perks: ['10% discount', 'Late checkout', 'Room upgrade']
  },
  gold: {
    name: 'Gold Member',
    color: '#FFD700',
    gradient: 'from-yellow-400 to-yellow-600',
    icon: '🥇',
    perks: ['15% discount', 'Free transfer', 'Guaranteed upgrade']
  },
  platinum: {
    name: 'Platinum Member',
    color: '#E5E4E2',
    gradient: 'from-slate-300 to-slate-500',
    icon: '💎',
    perks: ['20% discount', 'Dedicated concierge', 'VIP treatment']
  }
};

export function LoyaltyCard({ tier, totalStays, totalSpent, points, nextTier }: LoyaltyCardProps) {
  const config = TIER_CONFIG[tier];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative"
    >
      {/* Loyalty Card */}
      <div className={`relative bg-gradient-to-br ${config.gradient} rounded-2xl p-6 text-white shadow-2xl overflow-hidden`}>
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-32 translate-x-32" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-24 -translate-x-24" />
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-white/80 text-sm mb-1">Villa Prince Rewards</p>
              <h3 className="text-2xl font-bold flex items-center gap-2">
                {config.icon} {config.name}
              </h3>
            </div>
            <Award className="w-12 h-12 opacity-50" />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <p className="text-white/70 text-xs mb-1">Total Stays</p>
              <p className="text-2xl font-bold">{totalStays}</p>
            </div>
            <div>
              <p className="text-white/70 text-xs mb-1">Points</p>
              <p className="text-2xl font-bold">{points.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-white/70 text-xs mb-1">Spent</p>
              <p className="text-2xl font-bold">${totalSpent.toLocaleString()}</p>
            </div>
          </div>

          {/* Perks */}
          <div className="space-y-2">
            <p className="text-white/80 text-sm font-semibold mb-3">Your Perks:</p>
            <div className="flex flex-wrap gap-2">
              {config.perks.map((perk, idx) => (
                <div
                  key={idx}
                  className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs"
                >
                  {perk}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Progress to Next Tier */}
      {nextTier && (
        <div className="mt-4 p-4 bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Progress to {nextTier.name}</p>
            <p className="text-sm font-semibold text-[#C9A45C]">
              {nextTier.staysNeeded} more {nextTier.staysNeeded === 1 ? 'stay' : 'stays'}
            </p>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ 
                width: `${Math.min(100, (totalStays / (totalStays + nextTier.staysNeeded)) * 100)}%` 
              }}
              transition={{ duration: 1, delay: 0.3 }}
              className="h-full bg-gradient-to-r from-[#C9A45C] to-[#B8934D]"
            />
          </div>
        </div>
      )}

      {/* Redeem Points CTA */}
      <div className="mt-4 p-4 bg-gradient-to-r from-[#C9A45C]/10 to-[#B8934D]/10 rounded-xl border border-[#C9A45C]/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Gift className="w-8 h-8 text-[#C9A45C]" />
            <div>
              <p className="font-semibold text-gray-900">Redeem Your Points</p>
              <p className="text-sm text-gray-600">{points} points available</p>
            </div>
          </div>
          <button className="px-4 py-2 bg-[#C9A45C] text-white rounded-lg hover:bg-[#B8934D] transition-colors text-sm font-medium">
            Redeem
          </button>
        </div>
      </div>
    </motion.div>
  );
}
