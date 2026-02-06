import { useState, useEffect } from 'react';
import { Star, MapPin, CheckCircle } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface Review {
  id: string;
  guestName: string;
  location: string;
  rating: number;
  date: string;
  title: string;
  review: string;
  verified: boolean;
}

interface Props {
  roomId: string;
  roomName: string;
}

export function RoomReviews({ roomId, roomName }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, [roomId]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/reviews/${roomId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      setReviews(data.reviews || []);
    } catch (err) {
      console.error('Error loading reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateAverageRating = () => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    return (sum / reviews.length).toFixed(1);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? 'fill-amber-400 text-amber-400'
                : 'fill-gray-200 text-gray-200'
            }`}
          />
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-100 rounded"></div>
          <div className="h-32 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <p className="text-gray-500">No reviews yet for {roomName}</p>
      </div>
    );
  }

  const avgRating = calculateAverageRating();

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-2">
          <h3 className="text-2xl font-bold text-gray-900">Guest Reviews</h3>
          <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            <span className="font-bold text-gray-900">{avgRating}</span>
            <span className="text-gray-600 text-sm">({reviews.length} reviews)</span>
          </div>
        </div>
        <p className="text-gray-600">What our guests are saying about {roomName}</p>
      </div>

      {/* Reviews Grid */}
      <div className="space-y-6">
        {reviews.map(review => (
          <div
            key={review.id}
            className="border-b border-gray-200 pb-6 last:border-0 last:pb-0"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h4 className="font-semibold text-gray-900">{review.guestName}</h4>
                  {review.verified && (
                    <div className="flex items-center gap-1 text-emerald-600 text-xs">
                      <CheckCircle className="w-4 h-4" />
                      <span>Verified Stay</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{review.location}</span>
                  <span>•</span>
                  <span>{new Date(review.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                </div>
              </div>
              {renderStars(review.rating)}
            </div>

            <h5 className="font-semibold text-gray-900 mb-2">{review.title}</h5>
            <p className="text-gray-700 leading-relaxed">{review.review}</p>
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-emerald-600">
              {reviews.filter(r => r.rating === 5).length}
            </div>
            <div className="text-sm text-gray-600">5-Star Reviews</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-600">{avgRating}</div>
            <div className="text-sm text-gray-600">Average Rating</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-600">
              {Math.round((reviews.filter(r => r.verified).length / reviews.length) * 100)}%
            </div>
            <div className="text-sm text-gray-600">Verified Stays</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-600">{reviews.length}</div>
            <div className="text-sm text-gray-600">Total Reviews</div>
          </div>
        </div>
      </div>
    </div>
  );
}
