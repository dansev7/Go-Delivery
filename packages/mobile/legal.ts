// Texts for customers, the same in the app and on the website. A lawyer has to check them before launch.
import { SUPPORT } from './support';

type Sections = [string, string][];
export const TERMS: Sections = [
  ['1. Introduction', 'Welcome to our online food delivery system. By using our service, you agree to be bound by the following terms and conditions. Please read them carefully.'],
  ['2. Account Registration', 'To access our services, you must register for an account. You are responsible for maintaining the confidentiality of your account details and for any activities under your account.'],
  ['3. Orders and Payments', 'Orders placed through our platform are subject to acceptance. Payments must be made through our secure payment gateway.'],
  ['4. Delivery', 'We strive to deliver your order within the estimated time. However, delays may occur due to unforeseen circumstances. We are not liable for any delays in delivery.'],
  ['5. Cancellation and Refunds', 'Orders can be canceled before they are processed. If an order you paid for is cancelled, you get the full amount back. It can take several business days to arrive.'],
  ['6. User Conduct', 'You agree to use our service for lawful purposes only. Any misuse of our platform may result in the termination of your account.'],
  ['7. Limitation of Liability', 'Our liability is limited to the maximum extent permitted by law. We are not responsible for any indirect, incidental, or consequential damages arising from your use of our service.'],
  ['8. Changes to Terms', 'We reserve the right to modify these terms at any time. Continued use of our service after any changes constitutes your acceptance of the new terms.'],
  ['9. Contact Us', 'If you have any questions or concerns regarding these terms, please contact our support team.'],
];

export const PRIVACY: Sections = [
  ['1. Introduction', 'This Privacy Policy outlines how we collect, use, and protect your personal information when you use our online food delivery system. By using our service, you agree to the collection and use of your information in accordance with this policy.'],
  ['2. Information We Collect', 'We may collect various types of information, including:\n- Personal Information: Such as your name, email address, phone number, and delivery address.\n- Payment Information: Including credit card details, which are processed securely by our payment gateway.\n- Usage Data: Information about how you use our service, including your IP address, browser type, and device information.\n- Exact location: Only when you press I am there now to save an address. The rider sees it while they bring your order.'],
  ['3. How We Use Your Information', 'We use the information we collect for the following purposes:\n- To process and fulfill your orders.\n- To communicate with you about your account or orders.\n- To improve our service and provide a better user experience.\n- To detect and prevent fraud and other security issues.'],
  ['3b. The Food Assistant', 'When you ask the assistant and AI is switched on, your question, the dishes it found and what you usually order are sent to our AI provider (Anthropic) to write the answer. Your name, contact details and address are not. We do not keep the conversation.'],
  ['4. How We Protect Your Information', 'We implement various security measures to protect your personal information. These include encryption, secure servers, and restricted access to your information.'],
  ['5. Sharing Your Information', 'We do not sell, trade, or otherwise transfer your personal information to third parties, except:\n- To trusted service providers who assist us in operating our service, as long as they agree to keep your information confidential.\n- When required by law or to protect our rights, property, or safety.'],
  ['6. Cookies', 'We use cookies to enhance your experience on our platform. Cookies are small files that a site or its service provider transfers to your device\u2019s storage through your web browser that enables the site\u2019s or service provider\u2019s systems to recognize your browser and capture certain information.'],
  ['7. Your Choices', 'You can choose to disable cookies through your browser settings, and you can opt-out of receiving marketing communications from us at any time.'],
  ['8. Changes to This Privacy Policy', 'We may update this Privacy Policy from time to time. Any changes will be posted on this page, and your continued use of our service after any changes have been made will constitute your acceptance of the new policy.'],
  ['9. Contact Us', `If you have any questions or concerns about this Privacy Policy, please contact us at ${SUPPORT.email} & ${SUPPORT.phone}.`],
];

export const QUESTIONS: Sections = [
  ['How do I place an order?', 'Choose a restaurant, add dishes with the plus button, then open your order at the bottom of the screen and pay. You can order from one restaurant at a time.'],
  ['What payment methods are accepted?', 'Telebirr, bank and card through Chapa. When the checkout offers it, you can also pay the rider in cash.'],
  ['Can I cancel or modify my order?', 'You can cancel until the restaurant accepts: open your order and press Cancel order. You get everything back that you paid. After that, call the restaurant: its number is on your order.'],
  ['How do I track my order?', 'Open Orders and choose your order. It shows each step, when to expect the food and, once a rider has it, how to reach them.'],
  ['How do I use a promo code?', 'Type it in at the checkout. You see the discount before you pay.'],
  ['How does the rider find me?', 'Under You, Addresses, you can save the exact spot when you are there, and leave a note such as the colour of your gate.'],
  ['My payment stopped halfway. Do I order again?', 'No. Your order is kept under Orders for an hour. Press Pay now there. We check with Chapa first, and anything paid twice comes back to you.'],
];
