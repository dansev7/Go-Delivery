import { InfoPage } from '@shared/InfoPage';

export default function TermsAndConditions() {
  return (
    <InfoPage
      title="Terms and conditions"
      intro="Welcome to our Rider Application. Before you use our services, please take a moment to read and understand our terms and conditions."
      sections={[
        ['1. Acceptance of Terms', 'By accessing and using our application, you agree to be bound by these terms and conditions. If you do not agree to any part of the terms, you should not use the application.'],
        ['2. Rider Responsibilities', 'As a rider, you are responsible for the proper and timely delivery of orders. You must ensure that you have valid documentation, follow traffic regulations, and provide excellent customer service.'],
        ['3. Account Security', 'You are responsible for maintaining the confidentiality of your account credentials. You should not share your account information with others, and you are responsible for any activities that occur under your account.'],
        ['4. Payments and Fees', 'You will be compensated for deliveries based on the agreed-upon terms. Fees may be deducted from your earnings for various reasons, such as cancellations or non-compliance with delivery protocols.'],
        ['5. Changes to Terms', 'We reserve the right to modify or update these terms at any time. It is your responsibility to review the terms regularly. Continued use of the app following any changes indicates your acceptance of the revised terms.'],
        ['6. Termination', 'We reserve the right to terminate your access to the application at any time if you breach any of these terms or for any other reason, with or without notice.'],
        // Must be completed by the owner before release, see docs/KNOWN_ISSUES.md
        ['7. Governing Law', 'These terms and conditions are governed by and construed in accordance with the laws of [Your Country]. Any disputes arising from these terms will be subject to the jurisdiction of the courts in [Your City].'],
      ]}
    />
  );
}
