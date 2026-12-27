import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import axios from 'axios'; // Make sure to install axios
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';

export default function ChangePasswordScreen() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const router = useRouter();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New password and confirmation do not match.");
      return;
    }

    try {
      const userId = await SecureStore.getItemAsync('userId');
      const token = await SecureStore.getItemAsync('userToken');
      
      const response = await axios.post(`${apiUrl}/users/${userId}/change-password`, {
        previousPassword: oldPassword,
        newPassword: newPassword,
      }, {
        headers: { Authorization: `${token}` },
      });

      Alert.alert("Success", response.data.message);
      router.back(); // Navigate back after successful change
    } catch (error) {
      Alert.alert("Error", error.response?.data?.message || "Failed to change password.");
    }
  };

  return (
    <View className="flex-1 bg-white p-4">
      {/* Back Arrow */}
      <TouchableOpacity onPress={() => router.back()} className="mt-8 mb-10">
        <FontAwesome6 name="arrow-left-long" size={24} color="black" />
      </TouchableOpacity>

      {/* Title and Description */}
      <Text className="text-2xl font-psemibold mb-2">Change Password</Text>
      <Text className="text-gray-600 font-pmedium mb-8">
        First, enter your previous password and then create a strong one for your account.
      </Text>

      {/* Text Fields with Eye Icon */}
      <View className="border border-gray-200 w-full h-14 px-4 bg-white-100 rounded-lg focus:border-secondary items-center flex-row mb-8">
        <TextInput
          placeholder="Previous Password"
          secureTextEntry={!showOldPassword}
          className="flex-1 text-black font-pmedium"
          value={oldPassword}
          onChangeText={setOldPassword}
        />
        <TouchableOpacity onPress={() => setShowOldPassword(!showOldPassword)}>
          <Ionicons name={showOldPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#333" />
        </TouchableOpacity>
      </View>

      <View className="border border-gray-200 w-full h-14 px-4 bg-white-100 rounded-lg focus:border-secondary items-center flex-row mb-8">
        <TextInput
          placeholder="New Password"
          secureTextEntry={!showNewPassword}
          className="flex-1 text-black font-pmedium"
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
          <Ionicons name={showNewPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#333" />
        </TouchableOpacity>
      </View>

      <View className="border border-gray-200 w-full h-14 px-4 bg-white-100 rounded-lg focus:border-secondary items-center flex-row mb-8">
        <TextInput
          placeholder="Confirm Password"
          secureTextEntry={!showConfirmPassword}
          className="flex-1 text-black font-pmedium"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
          <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Change Password Button */}
      <TouchableOpacity
        onPress={handleChangePassword}
        className="bg-orange-500 p-4 mt-10 rounded-full items-center"
      >
        <Text className="text-white font-bold text-xl">Change Password</Text>
      </TouchableOpacity>
    </View>
  );
}