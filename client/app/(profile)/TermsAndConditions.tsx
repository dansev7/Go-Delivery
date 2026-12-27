import { InfoPage } from '@shared/InfoPage';

export default function TermsAndConditions() {
  return (
    <InfoPage
      title="Terms and conditions"
      sections={[
        ['1. Introduction', 'Welcome to our online food delivery system. By using our service, you agree to be bound by the following terms and conditions. Please read them carefully.'],
        ['2. Account Registration', 'To access our services, you must register for an account. You are responsible for maintaining the confidentiality of your account details and for any activities under your account.'],
        ['3. Orders and Payments', 'Orders placed through our platform are subject to acceptance. Payments must be made through our secure payment gateway. All transactions are final and non-refundable.'],
        ['4. Delivery', 'We strive to deliver your order within the estimated time. However, delays may occur due to unforeseen circumstances. We are not liable for any delays in delivery.'],
        ['5. Cancellation and Refunds', 'Orders can be canceled before they are processed. Refunds are issued at our discretion and may take several business days to process.'],
        ['6. User Conduct', 'You agree to use our service for lawful purposes only. Any misuse of our platform may result in the termination of your account.'],
        ['7. Limitation of Liability', 'Our liability is limited to the maximum extent permitted by law. We are not responsible for any indirect, incidental, or consequential damages arising from your use of our service.'],
        ['8. Changes to Terms', 'We reserve the right to modify these terms at any time. Continued use of our service after any changes constitutes your acceptance of the new terms.'],
        ['9. Contact Us', 'If you have any questions or concerns regarding these terms, please contact our support team.'],
      ]}
    />
  );
}
