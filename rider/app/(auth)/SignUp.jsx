import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import CustomButton from '../../components/CustomeButton';

// Rider accounts are created by an administrator, in the admin dashboard
export default function SignUp() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 justify-center p-4 bg-white">
      <View className="w-full px-4">
        <Text className="text-2xl font-bold mb-4 text-center">Become a GO Delivery rider</Text>
        <Text className="text-base text-gray-800 text-center">
          Rider accounts are created by GO Delivery. Contact the office with your name, phone number and
          vehicle, and you will receive your email and password to sign in.
        </Text>
        <CustomButton title="Back to Sign In" handlePress={() => router.replace('/SignIn')} containerStyle="mt-7" />
      </View>
    </SafeAreaView>
  );
}
