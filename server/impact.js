import { Pickup } from './models.js';

const carbonFactors = {
  'Dry Waste': 0.6,
  'Wet Waste': 0.42,
  'Plastic Waste': 2.3,
  'Paper Waste': 1.1,
  'Metal Waste': 4,
  'Glass Waste': 0.85,
  'E-Waste': 5.5,
  'Hazardous Waste': 0.6
};

export async function pickupImpact(owner) {
  const groups = await Pickup.aggregate([
    { $match: { status: 'Completed', ...(owner ? { owner } : {}) } },
    { $group: { _id: '$wasteCategory', weightKg: { $sum: '$weight' }, completed: { $sum: 1 }, points: { $sum: '$points' } } },
    { $sort: { weightKg: -1, _id: 1 } }
  ]);
  const categories = groups.map(({ _id, weightKg }) => ({
    category: _id, weightKg, carbonKg: weightKg * (carbonFactors[_id] ?? 0.6)
  }));
  return {
    categories,
    weightKg: categories.reduce((total, item) => total + item.weightKg, 0),
    carbonKg: categories.reduce((total, item) => total + item.carbonKg, 0),
    completed: groups.reduce((total, item) => total + item.completed, 0),
    points: groups.reduce((total, item) => total + item.points, 0)
  };
}
