import { InfoPage } from '@shared/InfoPage';

export default function AboutUs() {
  return (
    <InfoPage
      title="About us"
      intro="Welcome to our application! We are committed to providing the best service to our users. Our team is dedicated to ensuring a seamless experience in managing your orders and deliveries."
      sections={[
        ['Our mission', 'Our mission is to connect customers with local restaurants and reliable delivery riders to make your dining experience enjoyable and efficient. We strive to offer an intuitive platform and excellent support to meet your needs.'],
        ['Talk to us', 'If you have any questions or feedback, please feel free to reach out to our support team through the contact page. We value your input and are here to assist you.'],
      ]}
    />
  );
}
