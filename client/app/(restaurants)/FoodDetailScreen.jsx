import React, { useState } from 'react';
import { View, Text, Image, Pressable, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons'; 
import Ionicons from '@expo/vector-icons/Ionicons';
import { imageUrl } from '../../config/api';

export default function FoodDetailScreen() {
  const { id, name, description, price, image } = useLocalSearchParams(); // Also include 'id' from params
  // console.log("ID, Name : , description : , Price : Image", id, name, description, price);
  const [quantity, setQuantity] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);

  const router = useRouter();

  const handleIncrement = () => {
    setQuantity(quantity + 1);
    setTotalAmount(totalAmount + parseFloat(price));
  };

  const handleDecrement = () => {
    if (quantity > 0) {
      setQuantity(quantity - 1);
      setTotalAmount(totalAmount - parseFloat(price));
    }
  };

  const handleClick = () => {
    // Create a cartItems object with the current item and quantity
    const cartItems = {
      [id]: {
        id,
        name,
        description,
        price,
        image,
        quantity,
      },
    };
    console.log("CartItems : ", cartItems);
    router.push({
      pathname: '/CheckoutScreen',
      params: {
        cartItems: JSON.stringify(cartItems), // Serialize cartItems to a JSON string
        totalAmount: totalAmount.toFixed(2), // Ensure totalAmount is a string
        // image, // Pass the image directly to CheckoutScreen
      },
    });
  };

  return (
    <View className="flex-1 bg-white">
      {/* Food Image */}
      <View
        className="w-full h-64 justify-end items-start"
      >
        <Image source={{ uri: imageUrl(image) }} className="absolute inset-0 w-full h-full" />
        {/* Back Button Positioned on Top of the Image */}
        <TouchableOpacity
          onPress={() => router.back()}
          className="absolute top-6 left-4 p-2 bg-white rounded-full"
        >
          <Ionicons name="chevron-back" size={24} color="black" />
        </TouchableOpacity>
      </View>

      {/* Food Details */}
      <View 
        className="flex-1 p-4 mt-[-60px] bg-white" 
        style={{
          borderTopLeftRadius: 30,
          borderTopRightRadius: 30,
          overflow: 'hidden',
        }}
      >
        <View className="flex flex-row gap-4 justify-center">
          <Text className="text-xl font-bold mb-6">{name}</Text>
          <Text className="text-2xl text-secondary-200 font-bold mb-4">{price} Br</Text>
        </View>
        <Text className="font-bold text-xl">Description</Text>
        <Text className="text-lg text-gray-700 mb-2">{description}</Text>
        
        {/* Quantity Control */}
        <View className="flex-row items-center justify-end mr-6 mt-4">
          <TouchableOpacity
            className="pl-4 pr-4 pt-2 pb-2 rounded-md border border-gray-300"
            onPress={handleDecrement}
            disabled={quantity === 0}
          >
            <Text className="text-xl text-gray-400">–</Text>
          </TouchableOpacity>
          <Text className="text-xl mx-4">{quantity}</Text>
          <TouchableOpacity
            className="pl-4 pr-4 pt-2 pb-2 rounded-md border border-gray-300"
            onPress={handleIncrement}
          >
            <Text className="text-xl text-gray-400">+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Cart Section Fixed at the Bottom */}
      <View className="absolute bottom-0 left-0 right-0 p-4">
        <TouchableOpacity
          className={`p-4 rounded-full flex flex-row justify-around items-center ${totalAmount > 0 ? 'bg-orange-500' : 'bg-gray-300'}`}
          disabled={totalAmount === 0}
          onPress={handleClick}
        >
          {/* Cart Icon with Count */}
          <View className="relative flex-row items-center">
            <View className="relative mr-2">
              {/* Using MaterialIcons for the cart icon */}
              <MaterialIcons name="shopping-cart" size={24} color="white" />
              {quantity > 0 && (
                <View className="absolute top-[-5px] right-[-5px] w-5 h-5 bg-red-500 rounded-full justify-center items-center">
                  <Text className="text-white font-bold text-xs">{quantity}</Text>
                </View>
              )}
            </View>
            {/* Total Amount Text */}
            <Text className="text-xl text-white">Total: {totalAmount} Br</Text>
          </View>
          <Text className="text-white font-bold text-xl ml-2">Buy Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
