import { SUPPORT } from '@shared/account';
import { InfoPage } from '@shared/InfoPage';

export default function PrivacyPolicy() {
  return (
    <InfoPage
      title="Privacy policy"
      sections={[
        ['1. Information We Collect', 'We may collect personal information such as your name, email address, phone number, and location data. We may also collect non-personal information about your device, browsing actions, and usage patterns. Your position is sent while you have food to deliver and the delivery is open on your screen, so the customer sees how far you are.'],
        ['2. How We Use Your Information', 'We use the information we collect to provide and improve the application, manage your account, process transactions, and communicate with you. We may also use the data for marketing and promotional purposes with your consent.'],
        ['3. Sharing Your Information', 'We may share your information with third-party service providers for operational purposes. We will not sell or rent your personal data to third parties without your consent, except where required by law.'],
        ['4. Data Security', 'We implement appropriate technical and organizational measures to protect your data. However, no method of transmission over the internet or electronic storage is 100% secure, and we cannot guarantee absolute security.'],
        ['5. Your Privacy Choices', 'You may update or delete your account information by accessing your profile settings. You may also contact us to request the deletion of your personal data from our systems.'],
        ['6. Changes to This Policy', 'We may update this Privacy Policy from time to time. Any changes will be effective immediately upon posting the revised policy within the application. Your continued use of the app indicates acceptance of the updated terms.'],
        ['7. Contact Us', `If you have any questions or concerns about this Privacy Policy or the practices of our application, please contact us at ${SUPPORT.email}.\n\nBy using our application, you agree to the collection and use of your information as described in this Privacy Policy.`],
      ]}
    />
  );
}
