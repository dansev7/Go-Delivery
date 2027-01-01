// The four parts of the day, each with its own meal

export const DAY_START = 6 * 60;
export const DAY_END = 24 * 60;

export const MOMENTS = [
  { until: 630, night: false, meal: 'Breakfast', plate: require('../assets/food/coffee.webp'), alt: 'A coffee with milk, seen from above' },
  { until: 960, night: false, meal: 'Lunch', plate: require('../assets/food/bowl.webp'), alt: 'A bowl of vegetables, egg and chicken' },
  { until: 1230, night: false, meal: 'Dinner', plate: require('../assets/food/spinach.webp'), alt: 'A pizza with greens and soft cheese' },
  { until: 1e9, night: true, meal: 'Late food', plate: require('../assets/food/burgerdark.webp'), alt: 'A burger with lettuce, tomato and cheese' },
];

/** Between midnight and sunrise it is still night */
export const momentAt = (minutes: number) => (minutes < DAY_START - 60 ? MOMENTS[3] : MOMENTS.find((m) => minutes < m.until) ?? MOMENTS[3]);

/** "breakfast", for "Dawit is bringing your breakfast" */
export const mealAt = (minutes: number) => (momentAt(minutes).night ? 'food' : momentAt(minutes).meal.toLowerCase());
