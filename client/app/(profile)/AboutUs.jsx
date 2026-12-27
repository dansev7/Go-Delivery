import React from 'react';
import { View, Text, ScrollView, Image } from 'react-native';

export default function AboutUs() {
  return (
    <ScrollView className="flex-1 bg-white p-5">
      {/* <View className="items-center mb-6">
        <Image
          source={}
          className="w-40 h-40"
          resizeMode="contain"
        />
      </View> */}

      <Text className="text-3xl font-bold text-center mb-4">About Us</Text>

      <Text className="text-base text-gray-800 mb-4">
        Welcome to GO Delivery, your number one source for all things food delivery. We're dedicated to providing you the best of online food ordering, with a focus on dependability, customer service, and uniqueness.
      </Text>

      <Text className="text-base text-gray-800 mb-4">
        Founded in 2024, GO Delivery has come a long way from its beginnings in Gondar. When we first started out, our passion for Online Food Delivery System drove us to start our own business.
      </Text>

      <Text className="text-base text-gray-800 mb-4">
        We now serve customers all over Gondar, and are thrilled that we're able to turn our passion into our own website.
      </Text>

      <Text className="text-base text-gray-800 mb-4">
        We hope you enjoy our service as much as we enjoy offering them to you. If you have any questions or comments, please don't hesitate to contact us.
      </Text>

      <Text className="text-base text-gray-800 mb-4">
        Sincerely,
      </Text>
      <Text className="text-base text-gray-800 mb-4">
        Daniel Ayele, Founder
      </Text>
    </ScrollView>
  );
}
