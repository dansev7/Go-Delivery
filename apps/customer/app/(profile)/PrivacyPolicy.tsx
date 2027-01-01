import { InfoPage } from '@shared/InfoPage';
import { PRIVACY } from '@shared/legal';

export default function PrivacyPolicy() {
  return <InfoPage title="Privacy policy" sections={PRIVACY} />;
}
