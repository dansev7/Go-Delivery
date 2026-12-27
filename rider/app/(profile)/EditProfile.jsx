import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, View, Text, TextInput, TouchableOpacity } from 'react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { styled } from 'nativewind';
import { useRouter } from 'expo-router';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTextInput = styled(TextInput);
const StyledTouchableOpacity = styled(TouchableOpacity);

const FIELDS = [
  { name: 'name', label: 'Full Name', placeholder: 'Enter your full name' },
  { name: 'phone_number', label: 'Phone Number', placeholder: 'Enter your phone number', keyboardType: 'phone-pad' },
  { name: 'address', label: 'Address', placeholder: 'Enter your address' },
];

export default function EditProfile() {
  const [profile, setProfile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const authHeaders = async () => ({
    headers: { Authorization: `${await SecureStore.getItemAsync('token')}` },
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${apiUrl}/users/profile`, await authHeaders());
        setProfile(data.data.user);
      } catch (error) {
        Alert.alert('Error', 'Could not load your profile. Please try again.');
        router.back();
      }
    })();
  }, []);

  const handleSave = async () => {
    if ((profile.name || '').trim().length < 2) {
      Alert.alert('Full name', 'Please enter your full name.');
      return;
    }
    setIsSaving(true);
    try {
      const { user_id, name, phone_number, address } = profile;
      await axios.put(`${apiUrl}/users/update/${user_id}`, { name: name.trim(), phone_number, address }, await authHeaders());
      Alert.alert('Success', 'Your profile was updated.');
      router.back();
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Could not save your profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white p-4" keyboardShouldPersistTaps="handled">
      <StyledText className="text-2xl font-bold mb-6 mt-8">Edit Profile</StyledText>

      {FIELDS.map(({ name, label, ...props }) => (
        <StyledView key={name} className="mb-4">
          <StyledText className="text-lg font-semibold mb-2">{label}</StyledText>
          <StyledTextInput
            className="border border-gray-300 rounded-lg px-4 py-2"
            value={profile?.[name] || ''}
            onChangeText={(value) => setProfile({ ...profile, [name]: value })}
            editable={Boolean(profile)}
            {...props}
          />
        </StyledView>
      ))}

      <StyledTouchableOpacity
        className={`bg-orange-500 rounded-full py-3 mt-4 items-center ${isSaving ? 'opacity-50' : ''}`}
        onPress={handleSave}
        disabled={!profile || isSaving}
      >
        <StyledText className="text-white text-lg font-semibold">Save</StyledText>
      </StyledTouchableOpacity>
    </ScrollView>
  );
}
