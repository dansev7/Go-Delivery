import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';

export default function ContactSupport() {
  const router = useRouter();

  const handleCallSupport = () => {
    // Handle calling support logic here
  };

  return (
    <View className="flex-1 bg-white p-5">
      

      {/* Title */}
      <Text className="text-2xl font-bold mb-4">Contact Support</Text>

      {/* Support Information */}
      <Text className="text-base text-gray-600 mb-6">
        If you have any issues or need assistance, feel free to reach out to our support team.
      </Text>

      {/* Phone Number */}
      <View className="flex-row items-center mb-4">
        <Icon name="phone" size={20} color="#ff6f00" />
        <Text className="text-xl font-bold text-orange-500 ml-3">+251-123-456-789</Text>
      </View>

      {/* Call Support Button */}
      <Pressable
        onPress={handleCallSupport}
        className="bg-orange-500 p-4 rounded-md items-center"
      >
        <Text className="text-white font-bold text-lg">Call Support</Text>
      </Pressable>
    </View>
  );
}
