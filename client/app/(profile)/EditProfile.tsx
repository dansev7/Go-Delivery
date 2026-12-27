import { EditProfilePage } from '@shared/EditProfilePage';
import { account } from '../../lib/api';

export default function EditProfile() {
  return <EditProfilePage account={account} addressLabel="Where we bring your food" addressHint="Street, house number, what to look for" />;
}
