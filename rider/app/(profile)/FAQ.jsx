import React from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

export default function FAQ() {
  const router = useRouter();

  const handleBack = () => {
    router.back(); // Go back to the previous screen
  };

  return (
    <View className="flex-1 bg-white p-4">
      <TouchableOpacity onPress={handleBack} className="flex-row items-center mb-4">
        <Feather name="arrow-left" size={24} color="black" />
        <Text className="text-lg font-pregular ml-2">Back</Text>
      </TouchableOpacity>

      <View className="mb-4">
        <Text className="text-2xl font-bold">FAQ</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text className="text-lg font-bold mb-2">Q1: How do I reset my password?</Text>
        <Text className="text-md font-pregular mb-4">
          To reset your password, go to the login screen and click on "Forgot Password." Follow the instructions to reset your password.
        </Text>

        <Text className="text-lg font-bold mb-2">Q2: How can I contact support?</Text>
        <Text className="text-md font-pregular mb-4">
          You can contact support by navigating to the "Contact Support" page within the app and submitting your message.
        </Text>

        <Text className="text-lg font-bold mb-2">Q3: What should I do if I encounter an error?</Text>
        <Text className="text-md font-pregular mb-4">
          If you encounter an error, please try restarting the app. If the issue persists, contact support for assistance.
        </Text>

        <Text className="text-lg font-bold mb-2">Q4: How can I update my profile information?</Text>
        <Text className="text-md font-pregular mb-4">
          To update your profile information, go to the "Profile" screen and select "Edit Profile" to make changes.
        </Text>
      </ScrollView>
    </View>
  );
}
