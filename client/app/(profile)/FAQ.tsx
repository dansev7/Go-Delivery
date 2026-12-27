import { InfoPage } from '@shared/InfoPage';

export default function FAQ() {
  return (
    <InfoPage
      title="Questions"
      sections={[
        ['How do I place an order?', 'Choose a restaurant, add dishes with the plus button, then open your order at the bottom of the screen and pay. You can order from one restaurant at a time.'],
        ['What payment methods are accepted?', 'We accept various payment methods, including credit/debit cards and mobile payments, using the Chapa payment gateway.'],
        ['Can I cancel or modify my order?', 'You can change your order until you pay for it. After that, call the restaurant: its number is on your order.'],
        ['How do I track my order?', 'Open Orders and choose your order. It shows each step, when to expect the food and, once a rider has it, how to reach them.'],
        ['My payment stopped halfway. Do I order again?', 'No. Your order is saved under Orders. Press Pay now there. We check with Chapa first, so you are not charged twice for the same order.'],
      ]}
    />
  );
}
