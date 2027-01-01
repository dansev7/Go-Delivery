import { InfoPage } from '@shared/InfoPage';
import { TERMS } from '@shared/legal';

export default function TermsAndConditions() {
  return <InfoPage title="Terms and conditions" sections={TERMS} />;
}
