import { InfoPage } from '@shared/InfoPage';

export default function AboutUs() {
  return (
    <InfoPage
      title="About us"
      intro={"Welcome to GO Delivery, your number one source for all things food delivery. We're dedicated to providing you the best of online food ordering, with a focus on dependability, customer service, and uniqueness."}
      sections={[
        ['Where we started', 'Founded in 2024, GO Delivery has come a long way from its beginnings in Gondar. When we first started out, our passion for Online Food Delivery System drove us to start our own business.'],
        ['Where we are now', "We now serve customers all over Addis Ababa, and are thrilled that we're able to turn our passion into our own website."],
        ['Thank you', "We hope you enjoy our service as much as we enjoy offering them to you. If you have any questions or comments, please don't hesitate to contact us.\n\nDaniel Ayele, Founder"],
      ]}
    />
  );
}
