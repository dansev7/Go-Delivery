import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

export default function ContactSupportScreen() {
  const [message, setMessage] = useState('');
  const router = useRouter();

  const handleBack = () => {
    router.back(); // Go back to the previous screen
  };

  const handleSubmit = () => {
    if (message.trim()) {
      Alert.alert('Support Request', 'Your message has been sent to support!', [{ text: 'OK' }]);
      setMessage(''); // Clear the message input
    } else {
      Alert.alert('Error', 'Please enter a message before submitting.');
    }
  };

  return (
    <View className="flex-1 bg-white p-4">
      <TouchableOpacity onPress={handleBack} className="flex-row items-center mb-4">
        <Feather name="arrow-left" size={24} color="black" />
        <Text className="text-lg font-pregular ml-2">Back</Text>
      </TouchableOpacity>

      <View className="mb-4">
        <Text className="text-2xl font-bold">Contact Support</Text>
      </View>

      <Text className="text-md font-pregular mb-4">
        If you have any questions or need assistance, please write your message below and we will get back to you as soon as possible.
      </Text>

      <TextInput
        multiline
        numberOfLines={6}
        value={message}
        onChangeText={setMessage}
        placeholder="Enter your message here..."
        className="border border-gray-300 p-3 rounded-lg mb-4"
      />

      <TouchableOpacity
        onPress={handleSubmit}
        className="bg-blue-500 py-2 px-6 rounded-full"
      >
        <Text className="text-white text-lg font-pregular">Send Message</Text>
      </TouchableOpacity>
    </View>
  );
}
