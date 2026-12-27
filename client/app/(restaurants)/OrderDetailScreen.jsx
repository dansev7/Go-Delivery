import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, Pressable, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import axios from 'axios';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as SecureStore from 'expo-secure-store';
import { imageUrl } from '../../config/api';


const OrderDetailScreen = () => {
  const { orderId, restaurant_name, restaurant_image, created_at, status } = useLocalSearchParams();
  const [orderItems, setOrderItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // State for pull-to-refresh
  const [orderStatus, setOrderStatus] = useState(""); // State for order status
  const router = useRouter();

  // Fetch order items function
  const fetchOrderItems = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      
      const response = await axios.get(`${apiUrl}/order-items/${orderId}`, {
        headers: { Authorization: `${token}` },
      });

      setOrderItems(response.data);
      const order = await axios.get(`${apiUrl}/orders/${orderId}`, {
        headers: { Authorization: `${token}` },
      });
      setOrderStatus(order.data.order_status);
      setLoading(false);
      setRefreshing(false); // Stop refreshing when done
    } catch (error) {
      console.error("Error fetching order items: ", error);
      setLoading(false);
      setRefreshing(false); // Stop refreshing on error
    }
  };

  useEffect(() => {
    // Fetch order items on component mount
    fetchOrderItems();

    // Set up auto-refresh to run every 5 seconds
    const interval = setInterval(() => {
      fetchOrderItems();
    }, 5000); // 5-second interval

    // Clear interval on component unmount
    return () => clearInterval(interval);
  }, [orderId]);

  // Function to handle pull-to-refresh
  const onRefresh = () => {
    setRefreshing(true); // Start the refreshing animation
    fetchOrderItems(); // Refetch data
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center">
        <ActivityIndicator size="large" color="#ff6347" />
      </View>
    );
  }

  const handleReviewPress = (item) => {
    router.push({
      pathname: '/ReviewScreen',
      params: {
        itemId: item.menu_item_id,
        itemName: item.name,
        itemImage: item.image,
        restaurant_id: item.restaurant_id
      },
    });
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 p-4"
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> // Add pull-to-refresh
        }
      >

        {/* <Text className="mt-6 text-center text-2xl font-bold mb-4">Order Details</Text> */}

        <Image
          source={{ uri: imageUrl(restaurant_image) }}
          className="w-full h-60 rounded-lg mb-4"
        />

        <Text className="text-left text-sm font-bold mb-4">
          Order Status: 
          <Text>
             {` ${(orderStatus || status || 'Unknown').replace(/_/g, ' ')}`}
          </Text> 
        </Text>
        <View className="mb-4">
          <Text className="text-lg font-bold">Restaurant: {restaurant_name}</Text>
          <Text className="text-gray-500">Ordered on: {new Date(created_at).toLocaleString()}</Text>
        </View>

        <Text className="text-lg font-bold mb-4">Order Items</Text>
        {orderItems.map(item => (
          <View key={item.order_item_id} className="mb-4 flex-row items-center">
            <Image
              source={{ uri: imageUrl(item.image) }}
              className="w-16 h-16 rounded-lg mr-4"
            />
            <View>
              <Text className="font-bold">{item.name}</Text>
              <Text className="text-gray-500">Quantity: {item.quantity}</Text>
              <Text className="text-gray-500">Price: {item.price}</Text>
              <TouchableOpacity
                onPress={() => handleReviewPress(item)}
                className="bg-secondary-100 rounded-lg p-2 mt-2"
              >
                <Text className="text-black text-center font-bold">Review Item</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Spacer at the bottom */}
      <View className="h-6" />
    </View>
  );
};

export default OrderDetailScreen;
