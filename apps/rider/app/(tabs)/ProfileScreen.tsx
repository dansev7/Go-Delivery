import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleQuestionMark, Clock3, FileText, Info, LockKeyhole, MessageCircle, Motorbike, Pencil, ShieldCheck, SunMoon } from '@shared/icons';
import { useSession } from '@shared/session';
import { Avatar, Button, Card, Choice, LinkRow, Screen, T, Tile, useStyles } from '@shared/ui';
import { ThemeChoice } from '@shared/themeMode';
import { useLoad } from '@shared/useLoad';
import { account, getRider } from '../../lib/api';

const VEHICLES: Record<string, string> = { motorcycle: 'Motorcycle', bicycle: 'Bicycle', car: 'Car', scooter: 'Scooter' };

export default function ProfileScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { user, clock, setClock, signOut } = useSession();
  const { data: rider } = useLoad(async () => getRider(user?.user_id ?? (await account.getProfile()).user_id));
  const leave = () => Alert.alert('Sign out?', 'You need your email and password to come back.', [
    { text: 'Stay', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: signOut },
  ]);
  const list = { paddingVertical: 0, paddingHorizontal: 14 };
  return (
    <Screen>
      <View style={[styles.row, { gap: 14, marginBottom: 18 }]}>
        <Avatar name={user?.name ?? 'Rider'} size={60} />
        <View style={{ flex: 1 }}>
          <T as="title" numberOfLines={2} adjustsFontSizeToFit style={{ fontSize: 26, lineHeight: 30 }}>{user?.name ?? ' '}</T>
          <T as="small" style={{ fontSize: 15 }}>{user?.phone_number || user?.email}</T>
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <Card style={[styles.row, { gap: 13 }]}>
          <Tile icon={Motorbike} size={52} />
          <View style={{ flex: 1 }}><T as="name">{VEHICLES[rider?.vehicle_type ?? ''] ?? 'Vehicle not set'}</T><T as="small">{rider?.location ? `Usually in ${rider.location}` : 'The office can change this'}</T></View>
        </Card>
        <Card style={list}>
          <View style={[styles.linkRow, styles.divider, { minHeight: 68 }]}>
            <Tile icon={Clock3} size={40} /><T as="strong" style={{ flex: 1, fontSize: 17 }}>Clock</T>
            <Choice label="Clock" value={clock} onChange={setClock} options={[{ value: 'standard', title: '1:20 PM' }, { value: 'ethiopian', title: '7:20' }]} />
          </View>
          <View style={[styles.linkRow, styles.divider, { minHeight: 68 }]}>
            <Tile icon={SunMoon} size={40} /><T as="strong" style={{ flex: 1, fontSize: 17 }}>Theme</T>
            <ThemeChoice account={account} />
          </View>
          <LinkRow icon={Pencil} title="Edit profile" onPress={() => router.push('/EditProfile')} />
          <LinkRow icon={LockKeyhole} title="Change password" onPress={() => router.push('/ChangePassword')} last />
        </Card>
        <Card style={list}>
          <LinkRow icon={CircleQuestionMark} title="Questions" onPress={() => router.push('/FAQ')} />
          <LinkRow icon={MessageCircle} title="Contact the office" onPress={() => router.push('/ContactSupport')} />
          <LinkRow icon={Info} title="About" onPress={() => router.push('/AboutUs')} />
          <LinkRow icon={ShieldCheck} title="Privacy" onPress={() => router.push('/PrivacyPolicy')} />
          <LinkRow icon={FileText} title="Terms" onPress={() => router.push('/TermsAndConditions')} last />
        </Card>
        <Button title="Sign out" kind="danger" height={56} onPress={leave} />
      </View>
    </Screen>
  );
}
