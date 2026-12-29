import { InfoPage } from '@shared/InfoPage';

export default function FAQ() {
  return (
    <InfoPage
      title="Questions"
      sections={[
        ['How do I place an order?', 'Choose a restaurant, add dishes with the plus button, then open your order at the bottom of the screen and pay. You can order from one restaurant at a time.'],
        ['What payment methods are accepted?', 'Telebirr, bank and card through Chapa. When the checkout offers it, you can also pay the rider in cash.'],
        ['Can I cancel or modify my order?', 'You can cancel until the restaurant accepts: open your order and press Cancel order. You get everything back that you paid. After that, call the restaurant: its number is on your order.'],
        ['How do I track my order?', 'Open Orders and choose your order. It shows each step, when to expect the food and, once a rider has it, how to reach them.'],
        ['How do I use a promo code?', 'Type it in at the checkout. You see the discount before you pay.'],
        ['How does the rider find me?', 'Under You, Addresses, you can save the exact spot when you are there, and leave a note such as the colour of your gate.'],
        ['My payment stopped halfway. Do I order again?', 'No. Your order is kept under Orders for an hour. Press Pay now there. We check with Chapa first, and anything paid twice comes back to you.'],
      ]}
    />
  );
}
