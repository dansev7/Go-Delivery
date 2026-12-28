import { EditProfilePage } from '@shared/EditProfilePage';
import { account } from '../../lib/api';

export default function EditProfile() {
  return <EditProfilePage account={account} />;
}
