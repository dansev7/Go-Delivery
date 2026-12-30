// Made-up restaurants for demonstrations. Any likeness to a real one is chance.
const SIZE = { name: 'Size', required: true, max: 1, choices: [{ name: 'Medium' }, { name: 'Large', price: 140 }] };
const EXTRAS = { name: 'Extras', max: 3, choices: [{ name: 'More cheese', price: 45 }, { name: 'Olives', price: 30 }, { name: 'Fresh chilli' }] };
const SPICE = { name: 'How spicy', required: true, max: 1, choices: [{ name: 'Mild' }, { name: 'Medium' }, { name: 'Hot, with mitmita' }] };
const INJERA = { name: 'Injera', max: 1, choices: [{ name: 'One more injera', price: 25 }] };
const MILK = { name: 'Milk', max: 1, choices: [{ name: 'Oat milk', price: 40 }] };

// share: how often it is ordered; trend: grows or shrinks over the weeks
module.exports = [
  { key: 'bella', name: 'Bella Addis', category: 'Pizza', location: 'Bole Medhanialem', image: 'place4', minutes: 35, position: [8.9965, 38.7872], hours: '10:00-23:00', busy: 11, menu: [
    ['Margherita', 420, 'Tomato, mozzarella and fresh basil on a thin crust', 'pizza-margherita', 5, 0, [SIZE, EXTRAS]],
    ['Pepperoni Pizza', 560, 'Beef pepperoni and plenty of cheese', 'pizza-pepperoni', 4, 0.9, [SIZE, EXTRAS]],
    ['Garden Pizza', 480, 'Artichoke, mushrooms and herbs, vegetarian', 'pizza-veg', 2, -0.7, [SIZE, EXTRAS]],
    ['Penne Arrabbiata', 340, 'Spicy tomato sauce with garlic and chilli', 'pasta', 2, 0],
    ['Tomato Soup', 210, 'Warm soup with cream and roasted almonds', 'soup', 1, 0] ] },
  { key: 'merkato', name: 'Burger Merkato', category: 'Burgers', location: 'Piassa', image: 'burger', minutes: 25, position: [9.0355, 38.7520], hours: '10:00-23:30', busy: 13, menu: [
    ['House Burger', 380, 'Beef, cheddar, pickles and house sauce', 'burger', 6, 0.3, [{ name: 'Extras', max: 3, choices: [{ name: 'Second patty', price: 150 }, { name: 'Cheddar', price: 40 }, { name: 'Fried egg', price: 35 }] }]],
    ['Crispy Chicken', 360, 'Fried chicken pieces with a pepper crust', 'chicken-fried', 4, 0],
    ['Loaded Fries', 180, 'Fries with cheese and herbs', 'fries', 4, 0],
    ['Club Sandwich', 290, 'Toasted, with chicken, egg and three sauces', 'sandwich', 2, -0.6],
    ['Chocolate Shake', 220, 'Thick milkshake with cream', 'milkshake', 1, 0] ] },
  { key: 'sheger', name: 'Sheger Kitchen', category: 'Habesha', location: 'Kazanchis', image: 'place3', minutes: 40, position: [9.0168, 38.7710], hours: '08:00-22:00', busy: 14, menu: [
    ['Beyaynetu', 280, 'Fasting platter with shiro, misir, gomen and salad on injera', 'beyaynetu', 6, 0.4, [INJERA]],
    ['Doro Wat', 450, 'Slow-cooked chicken in berbere with egg, on injera', 'doro', 5, 0, [SPICE, INJERA]],
    ['Special Kitfo', 520, 'Minced beef with spiced butter and ayib', 'kitfo', 3, 0, [{ name: 'Cooked', required: true, max: 1, choices: [{ name: 'Raw' }, { name: 'Lightly cooked' }, { name: 'Well done' }] }]],
    ['Shiro Tegabino', 220, 'Fasting chickpea stew, served bubbling', 'shiro', 4, 0, [SPICE, INJERA]],
    ['Beef Tibs', 430, 'Beef fried with onion, rosemary and awaze', 'tibs', 3, 0, [SPICE]] ] },
  { key: 'green', name: 'Green Fork', category: 'Healthy', location: 'Old Airport', image: 'place2', minutes: 25, position: [8.9935, 38.7340], hours: '08:00-21:00', busy: 7, menu: [
    ['Rainbow Bowl', 340, 'Avocado, chickpeas, sweet potato and fresh vegetables', 'salad', 5, 0.8],
    ['Avocado Toast', 260, 'Whole-grain bread, avocado and soft eggs', 'toast', 3, 0],
    ['Grilled Chicken Plate', 460, 'Chicken breast with grilled vegetables and lemon', 'chicken-grilled', 3, 0],
    ['Fruit Smoothie', 190, 'Banana, mango and strawberry with yoghurt', 'smoothie', 2, 0] ] },
  { key: 'roast', name: 'Roast & Rice', category: 'Chicken', location: 'CMC', image: 'chicken-roast', minutes: 40, position: [9.0208, 38.8450], hours: '11:00-22:00', busy: 8, menu: [
    ['Whole Roast Chicken', 780, 'With lemon and herbs, enough for three', 'chicken-roast', 3, 0],
    ['Vegetable Rice', 290, 'Saffron rice with peas, peppers and lemon', 'rice', 4, 0],
    ['Coconut Curry', 390, 'Spicy red curry with vegetables', 'curry', 3, 0.5] ] },
  { key: 'buna', name: 'Buna Corner', category: 'Breakfast', location: 'Arat Kilo', image: 'place5', minutes: 20, position: [9.0335, 38.7635], hours: '06:30-20:00', busy: 10, menu: [
    ['Macchiato', 70, 'Strong Ethiopian coffee with a little milk', 'coffee', 7, 0, [MILK]],
    ['Butter Croissant', 110, 'Baked this morning', 'croissant', 5, 0],
    ['Egg on Toast', 190, 'Fried egg and avocado on toast', 'eggs', 4, 0.4],
    ['Honey Pancakes', 230, 'A stack with honey and butter', 'pancakes', 3, 0],
    ['Orange Juice', 130, 'Pressed when you order', 'juice', 3, 0] ] },
  { key: 'lake', name: 'Lake House', category: 'Fish', location: 'Sarbet', image: 'place1', minutes: 35, position: [9.0020, 38.7430], hours: '11:00-22:00', busy: 5, menu: [
    ['Grilled Salmon', 890, 'With greens and lime', 'fish', 3, 0],
    ['Shrimp Spaghetti', 680, 'Tomatoes, garlic and herbs', 'spaghetti', 3, 0] ] },
  { key: 'arada', name: 'Sweet Arada', category: 'Desserts', location: 'Arada', image: 'cake', minutes: 25, position: [9.0390, 38.7480], hours: '10:00-22:00', busy: 6, menu: [
    ['Chocolate Cake', 240, 'A slice with dark chocolate and cream', 'cake', 5, 0],
    ['Strawberry Ice Cream', 150, 'Two scoops in a cone', 'icecream', 3, 0],
    ['Party Cake', 1900, 'A whole chocolate cake, order a day before', 'cake', 0, 0] ] },
];
