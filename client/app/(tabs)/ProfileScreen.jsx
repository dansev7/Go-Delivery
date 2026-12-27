import React, { useState } from 'react';
import { View, Text, Image, Pressable, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import Icon from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
// import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store'; // Import SecureStore

export default function ProfileScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const router = useRouter();

  const handleOptionPress = (page) => {
    router.push(page);
  };

  const handleLogout = () => {
    setModalVisible(true);
  };

  const confirmLogout = async () => {
    setModalVisible(false);
    await SecureStore.deleteItemAsync('userToken'); // Remove token from SecureStorage
    await SecureStore.deleteItemAsync('userEmail');
    await SecureStore.deleteItemAsync('firstName');
    await SecureStore.deleteItemAsync('lastName');
    await SecureStore.deleteItemAsync('userId');
    await SecureStore.deleteItemAsync('phoneNumber');
    router.replace("/SignIn"); 
  };

  const cancelLogout = () => {
    setModalVisible(false);
  };

  const handleEditProfile = () => {
    router.push('EditProfile'); // Navigate to EditProfile page
  };

  return (
    <View className="flex-1 bg-white p-4">
      <TouchableOpacity
        className="absolute z-10 right-6 top-6 flex flex-row border-2 border-orange-400 p-1 px-3 rounded-lg items-center justify-center"
        onPress={handleEditProfile}
      >
        <Feather name="edit" size={25} color="orange" />
        <Text className='flex flex-row font-pregular text-lg ml-2 text-orange-400'>Edit</Text>
      </TouchableOpacity>

      <View className="items-center mb-6 mt-10">
        <Text className="text-2xl font-bold mt-2">Profile Details</Text>
      </View>

      <View className="flex-1">
        {[
          { label: 'Change Password', icon: 'lock', page: 'ChangePassword' },
          { label: 'Terms and Conditions', icon: 'file-text', page: 'TermsAndConditions' },
          { label: 'Privacy Policy', icon: 'shield', page: 'PrivacyPolicy' },
          { label: 'Contact Support', icon: 'envelope', page: 'ContactSupport' },
          { label: 'FAQ', icon: 'question-circle', page: 'FAQ' },
          { label: 'About Us', icon: 'info-circle', page: 'AboutUs' },
          { label: 'Logout', icon: 'sign-out', action: handleLogout }
        ].map((item, index) => (
          <TouchableOpacity
            key={index}
            className="flex-row items-center justify-between p-3 border-b border-gray-200"
            onPress={item.action ? item.action : () => handleOptionPress(item.page)}
          >
            <View className="flex-row items-center">
              <Icon name={item.icon} size={24} color="#333" />
              <Text className="ml-3 text-lg">{item.label}</Text>
            </View>
            <Feather name="chevron-right" size={24} color="black" />
          </TouchableOpacity>
        ))}
      </View>

      <Modal
        transparent={true}
        visible={modalVisible}
        animationType="fade"
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-gray-50 p-4 rounded-2xl w-80">
            <View className='items-center justify-center'>
              <Icon name='sign-out' size={40} color="black" />
              <Text className='font-psemibold text-xl'>Log Out</Text>
            </View>
            <Text className="text-md text-center mt-4 font-pregular mb-4">Are you sure you want to logout?</Text>
            <View className="flex-row justify-between">
              <TouchableOpacity  
                className="border border-black-200 border-solid py-2 px-8 mr-2 rounded-full"
                onPress={cancelLogout}
              >
                <Text className="text-gray-800 font-pregular">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                className={`bg-red-500 py-2 px-8 rounded-full ${isLoading ? 'opacity-60' : 'opacity-80'}`}
                onPress={confirmLogout}
              >
                <Text className="text-black font-pregular">Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  profileImage: {
    borderWidth: 4,
    borderColor: '#ff6f00',
  },
});
