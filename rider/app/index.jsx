import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import CustomButton from '../components/CustomeButton';

export default function GetStarted() {
  const router = useRouter();

  const handleGetStarted = () => {
    router.push('/SignIn'); // Navigate to the SignIn page
  };

  return (
    <View className="flex-1 justify-center items-center bg-white">
      <Text className="text-2xl font-bold mb-8">Welcome to Food Delivery App</Text>
      <CustomButton
            title="Get Started"
            handlePress={handleGetStarted}
            containerStyle="w-[90%] mt-7"
          />
    </View>
  );
}
