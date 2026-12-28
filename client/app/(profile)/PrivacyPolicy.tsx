import { InfoPage } from '@shared/InfoPage';
import { SUPPORT } from '@shared/account';

export default function PrivacyPolicy() {
  return (
    <InfoPage
      title="Privacy policy"
      sections={[
        ['1. Introduction', 'This Privacy Policy outlines how we collect, use, and protect your personal information when you use our online food delivery system. By using our service, you agree to the collection and use of your information in accordance with this policy.'],
        ['2. Information We Collect', 'We may collect various types of information, including:\n- Personal Information: Such as your name, email address, phone number, and delivery address.\n- Payment Information: Including credit card details, which are processed securely by our payment gateway.\n- Usage Data: Information about how you use our service, including your IP address, browser type, and device information.\n- Exact location: Only when you press I am there now to save an address. The rider sees it while they bring your order.'],
        ['3. How We Use Your Information', 'We use the information we collect for the following purposes:\n- To process and fulfill your orders.\n- To communicate with you about your account or orders.\n- To improve our service and provide a better user experience.\n- To detect and prevent fraud and other security issues.'],
        ['4. How We Protect Your Information', 'We implement various security measures to protect your personal information. These include encryption, secure servers, and restricted access to your information.'],
        ['5. Sharing Your Information', 'We do not sell, trade, or otherwise transfer your personal information to third parties, except:\n- To trusted service providers who assist us in operating our service, as long as they agree to keep your information confidential.\n- When required by law or to protect our rights, property, or safety.'],
        ['6. Cookies', 'We use cookies to enhance your experience on our platform. Cookies are small files that a site or its service provider transfers to your device\u2019s storage through your web browser that enables the site\u2019s or service provider\u2019s systems to recognize your browser and capture certain information.'],
        ['7. Your Choices', 'You can choose to disable cookies through your browser settings, and you can opt-out of receiving marketing communications from us at any time.'],
        ['8. Changes to This Privacy Policy', 'We may update this Privacy Policy from time to time. Any changes will be posted on this page, and your continued use of our service after any changes have been made will constitute your acceptance of the new policy.'],
        ['9. Contact Us', `If you have any questions or concerns about this Privacy Policy, please contact us at ${SUPPORT.email} & ${SUPPORT.phone}.`],
      ]}
    />
  );
}
