import { ProfileCards } from '@shared/profile';
import { Head } from '@shared/ui';

export default function ProfilePage() {
  return <><Head title="You" /><div className="grid"><ProfileCards className="c6" /></div></>;
}
