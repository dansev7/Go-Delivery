import { ChangePasswordPage } from '@shared/ChangePasswordPage';
import { account } from '../../lib/api';

export default function ChangePassword() {
  return <ChangePasswordPage account={account} />;
}
