import React, { useState, useEffect } from 'react';
import { View, TextInput, FlatList, Text, Image, Pressable, ActivityIndicator } from 'react-native';
import Icon from '@expo/vector-icons/FontAwesome';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { imageUrl } from '../config/api';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]); // For displaying filtered results
  const [allRestaurants, setAllRestaurants] = useState([]); // To store all restaurant data
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const router = useRouter();

  useEffect(() => {
    const fetchRestaurants = async () => {
      setIsLoading(true);
      try {
        const token = await SecureStore.getItemAsync('userToken');
        const response = await axios.get(`${apiUrl}/restaurants`, {
          headers: {
            Authorization: `${token}`,
          },
        });
        setAllRestaurants(response.data); // Store all restaurants
        setSearchResults(response.data);  // Initially display all restaurants
      } catch (error) {
        setError('Error fetching restaurants.');
        console.error('Error fetching restaurants:', error); 
      } finally {
        setIsLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  const handleSearch = (text) => {
    setQuery(text); // Update the query state
    if (text === '') {
      // If the input is empty, display all restaurants
      setSearchResults(allRestaurants);
    } else {
      // Filter restaurants based on the query
      const filteredRestaurants = allRestaurants.filter(restaurant => 
        restaurant.name.toLowerCase().includes(text.toLowerCase())
      );
      setSearchResults(filteredRestaurants);
    }
  };

  const storeRestaurantId = async (id) => {
    await SecureStore.setItemAsync('restaurantId', id.toString());
  };

  const handlePressRestaurant = async (restaurant) => {
    await storeRestaurantId(restaurant.restaurant_id);
    router.push({
      pathname: '/MenuScreen',
      params: {
        restaurantId: restaurant.restaurant_id,
        image: restaurant.image, 
        name: restaurant.name, 
      },
    });
  };

  return (
    <View className="flex-1 p-4 mt-4">
      {/* Search Input */}
      <View className="flex-row items-center mb-4 border border-gray-300 rounded-full p-3">
        <Icon name="search" size={20} color="gray" />
        <TextInput
          className="flex-1 ml-2 p-0"
          placeholder="Search for food..."
          value={query}
          onChangeText={(text) => handleSearch(text)} // Call handleSearch on every input change
        />
      </View>

      {/* Search Results */}
      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#ff6347" />
        </View>
      ) : error ? (
        <View className="flex-1 justify-center items-center">
          <Text>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={searchResults} // Use filtered results
          keyExtractor={(item) => item.restaurant_id.toString()}
          renderItem={({ item }) => (
            <Pressable
              className="mb-4 flex-row items-center border-b border-gray-300 rounded-lg"
              onPress={() => handlePressRestaurant(item)}
            >
              <Image
                source={{ uri: imageUrl(item.logo) }}
                className="w-28 h-28 rounded-lg mr-3"
              />
              <View>
                <Text className="text-lg">{item.name}</Text>
                <Text className="text-sm text-gray-600">
                  Avg {item.average_delivery_time} delivery time
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
