import { Linking } from 'react-native';
import { SUPPORT } from '@shared/account';
import { Phone } from '@shared/icons';
import { InfoPage } from '@shared/InfoPage';
import { Button } from '@shared/ui';

// Rider accounts are created by an administrator, in the admin dashboard
export default function SignUp() {
  return (
    <InfoPage title="Become a GO Delivery rider" intro="Rider accounts are created by GO Delivery. Contact the office with your name, phone number and vehicle, and you will receive your email and password to sign in." sections={[]}>
      <Button title={`Call ${SUPPORT.phone}`} icon={Phone} onPress={() => Linking.openURL(`tel:${SUPPORT.phone}`)} />
    </InfoPage>
  );
}
