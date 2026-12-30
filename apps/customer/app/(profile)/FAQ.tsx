import { InfoPage } from '@shared/InfoPage';
import { QUESTIONS } from '@shared/legal';

export default function FAQ() {
  return <InfoPage title="Questions" sections={QUESTIONS} />;
}
