// The signed-in person's own details, the same in both dashboards
import { useState, type FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { api, errorText, token } from './api';
import { useSession } from './session';
import { setThemeMode, useThemeMode, type ThemeMode } from './themeMode';
import { Avatar, Button, Card, Choice, Field, PhotoButton, useToast } from './ui';

/** `address` is off where people have a list of addresses */
export function ProfileCards({ className, address = true }: { className: string; address?: boolean }) {
  const { user, setUser, signOut } = useSession();
  const toast = useToast();
  const mode = useThemeMode();
  const [form, setForm] = useState({ name: user.name, phone_number: user.phone_number ?? '', address: user.address ?? '', profile_picture: user.profile_picture });
  const [passwords, setPasswords] = useState({ previousPassword: '', newPassword: '', again: '' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy('profile');
    try {
      await api.put(`/users/update/${user.user_id}`, form);
      setUser({ ...user, ...form });
      toast('Your details are saved');
    } catch (e) {
      toast(errorText(e), true);
    }
    setBusy('');
  };
  const change = async (event: FormEvent) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.again) return setProblem('The new passwords are not the same');
    setBusy('password');
    setProblem('');
    try {
      const { data } = await api.post<{ token: string }>(`/users/${user.user_id}/change-password`, { previousPassword: passwords.previousPassword, newPassword: passwords.newPassword });
      token.set(data.token); // a new password ends all logins, this one included
      setPasswords({ previousPassword: '', newPassword: '', again: '' });
      toast('Your password is changed. Other computers and phones are signed out.');
    } catch (e) {
      setProblem(errorText(e));
    }
    setBusy('');
  };

  return (
    <>
      <Card title="You" className={className} side={<Button kind="line" icon={LogOut} onClick={signOut}>Sign out</Button>}>
        <form className="stack" onSubmit={save}>
          <div className="row" style={{ flexWrap: 'wrap' }}><Avatar name={form.name || user.name} image={form.profile_picture} size={64} /><div className="grow" style={{ flexBasis: 200, overflowWrap: 'anywhere' }}><b>{user.email}</b><br /><small>Your email is what you sign in with</small></div><PhotoButton label="Change photo" onPick={(profile_picture) => setForm({ ...form, profile_picture })} /></div>
          <div className="fields">
            <Field label="Name"><input required minLength={2} value={form.name} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Phone"><input type="tel" value={form.phone_number} autoComplete="tel" onChange={(e) => setForm({ ...form, phone_number: e.target.value })} /></Field>
          </div>
          {address && <Field label="Address"><input value={form.address} autoComplete="street-address" onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>}
          <div><Button type="submit" busy={busy === 'profile'}>Save your details</Button></div>
        </form>
      </Card>
      <Card title="Look" className={className}><Choice<ThemeMode> label="Look" value={mode} onChange={setThemeMode} options={[['auto', 'As this computer'], ['light', 'Light'], ['dark', 'Dark']]} /></Card>
      <Card title="Password" className={className}>
        <form className="stack" onSubmit={change}>
          <input type="hidden" name="username" autoComplete="username" value={user.email} readOnly />
          <Field label="Current password"><input type="password" required autoComplete="current-password" value={passwords.previousPassword} onChange={(e) => setPasswords({ ...passwords, previousPassword: e.target.value })} /></Field>
          <Field label="New password" hint="At least 8 characters, with a small letter, a capital letter and a number"><input type="password" required minLength={8} autoComplete="new-password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} /></Field>
          <Field label="New password again"><input type="password" required autoComplete="new-password" value={passwords.again} onChange={(e) => setPasswords({ ...passwords, again: e.target.value })} /></Field>
          {problem && <p role="alert" className="problem">{problem}</p>}
          <div><Button type="submit" busy={busy === 'password'}>Change password</Button></div>
        </form>
      </Card>
    </>
  );
}
