import { Linking, View } from 'react-native';
import { Mail, Phone } from '@shared/icons';
import { InfoPage } from '@shared/InfoPage';
import { Button } from '@shared/ui';
import { SUPPORT } from '../../lib/support';

export default function ContactSupport() {
  return (
    <InfoPage title="Contact us" intro="If you have any issues or need assistance, feel free to reach out to our support team." sections={[]}>
      <View style={{ gap: 12 }}>
        <Button title={`Call ${SUPPORT.phone}`} icon={Phone} onPress={() => Linking.openURL(`tel:${SUPPORT.phone}`)} />
        <Button title="Send an email" icon={Mail} kind="soft" onPress={() => Linking.openURL(`mailto:${SUPPORT.email}`)} />
      </View>
    </InfoPage>
  );
}
