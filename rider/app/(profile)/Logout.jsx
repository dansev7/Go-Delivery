import {React} from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';

export default function Logout() {
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert(
      "Confirm Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: () => router.replace('/SignIn'), // Directs to the (auth) tabs
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <View className="flex-1 justify-center items-center bg-white p-4">
      <TouchableOpacity
        onPress={handleLogout}
        className="bg-red-600 p-4 rounded-md items-center"
      >
        <Text className="text-white font-bold text-lg">Logout</Text>
      </TouchableOpacity>
    </View>
  );
}
