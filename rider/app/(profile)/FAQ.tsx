import { InfoPage } from '@shared/InfoPage';

export default function FAQ() {
  return (
    <InfoPage
      title="Questions"
      sections={[
        ['How do I reset my password?', 'If you know your password, change it under Profile. If you forgot it, contact the office and they will set a new one.'],
        ['How can I contact support?', 'Open Contact the office under Profile to call or write.'],
        ['What should I do if I encounter an error?', 'Pull the page down to load it again, or close and reopen the app. If the issue persists, contact the office.'],
        ['How can I update my profile information?', 'Open Profile and choose Edit profile. The office changes your vehicle and area.'],
        ['When do I slide?', 'Once when you have the food in your bag, and once when the customer has it. For a cash order, slide after you have the money.'],
        ['What do I do with the cash?', 'Earnings shows how much you hold for the office. Hand it in, and the office sets it back to zero.'],
        ['Can I give a delivery back?', 'Yes, until you pick it up. Open the delivery and press Give this delivery back.'],
        ['Why can I not go off duty?', 'Finish the delivery you have first. Then the switch works again.'],
      ]}
    />
  );
}
