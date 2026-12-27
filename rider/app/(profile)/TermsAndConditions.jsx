import React from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

export default function TermsAndConditions() {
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
        <Text className="text-2xl font-bold">Terms and Conditions</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text className="text-md font-pregular mb-4">
          Welcome to our Rider Application. Before you use our services, please take a moment to read and understand our terms and conditions.
        </Text>

        <Text className="text-lg font-bold mb-2">1. Acceptance of Terms</Text>
        <Text className="text-md font-pregular mb-4">
          By accessing and using our application, you agree to be bound by these terms and conditions. If you do not agree to any part of the terms, you should not use the application.
        </Text>

        <Text className="text-lg font-bold mb-2">2. Rider Responsibilities</Text>
        <Text className="text-md font-pregular mb-4">
          As a rider, you are responsible for the proper and timely delivery of orders. You must ensure that you have valid documentation, follow traffic regulations, and provide excellent customer service.
        </Text>

        <Text className="text-lg font-bold mb-2">3. Account Security</Text>
        <Text className="text-md font-pregular mb-4">
          You are responsible for maintaining the confidentiality of your account credentials. You should not share your account information with others, and you are responsible for any activities that occur under your account.
        </Text>

        <Text className="text-lg font-bold mb-2">4. Payments and Fees</Text>
        <Text className="text-md font-pregular mb-4">
          You will be compensated for deliveries based on the agreed-upon terms. Fees may be deducted from your earnings for various reasons, such as cancellations or non-compliance with delivery protocols.
        </Text>

        <Text className="text-lg font-bold mb-2">5. Changes to Terms</Text>
        <Text className="text-md font-pregular mb-4">
          We reserve the right to modify or update these terms at any time. It is your responsibility to review the terms regularly. Continued use of the app following any changes indicates your acceptance of the revised terms.
        </Text>

        <Text className="text-lg font-bold mb-2">6. Termination</Text>
        <Text className="text-md font-pregular mb-4">
          We reserve the right to terminate your access to the application at any time if you breach any of these terms or for any other reason, with or without notice.
        </Text>

        <Text className="text-lg font-bold mb-2">7. Governing Law</Text>
        <Text className="text-md font-pregular mb-4">
          These terms and conditions are governed by and construed in accordance with the laws of [Your Country]. Any disputes arising from these terms will be subject to the jurisdiction of the courts in [Your City].
        </Text>

        <Text className="text-md font-pregular mb-10">
          Thank you for using our application. We hope you have a great experience as a rider!
        </Text>
      </ScrollView>
    </View>
  );
}
