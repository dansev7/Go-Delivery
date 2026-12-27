import React, { useState, useEffect, useRef } from 'react';
import { View, Text, FlatList, TextInput, Image, Pressable, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import { styled } from 'nativewind';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { imageUrl } from '../../config/api';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledPressable = styled(Pressable);
const StyledTextInput = styled(TextInput);

export default function CheckoutScreen() {
  const { cartItems: rawCartItems, totalAmount } = useLocalSearchParams();
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [userDetails, setUserDetails] = useState({});
  const [orderId, setOrderId] = useState(null); // Created once, reused if the customer retries the payment
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isConfirming = useRef(false); // The payment page can report the same address twice
  const router = useRouter();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  // The menu sends an array, the food detail screen an object keyed by id
  const cartItems = Object.values(rawCartItems ? JSON.parse(rawCartItems) : {});

  useEffect(() => {
    const fetchUserDetails = async () => {
      const firstName = await SecureStore.getItemAsync('firstName');
      const lastName = await SecureStore.getItemAsync('lastName');
      const email = await SecureStore.getItemAsync('userEmail');
      const userId = await SecureStore.getItemAsync('userId');
      const restaurantId = await SecureStore.getItemAsync('restaurantId');
      const token = await SecureStore.getItemAsync('userToken');

      setUserDetails({ first_name: firstName, last_name: lastName, email, userId, restaurantId, token: token });
    };

    fetchUserDetails();
  }, []);

  const authHeaders = { headers: { Authorization: `${userDetails.token}` } };

  // The server works out the price; the app only says what was ordered and where to
  const createOrder = async () => {
    const response = await axios.post(
      `${apiUrl}/orders/${userDetails.restaurantId}`,
      {
        items: cartItems.map((item) => ({
          menu_item_id: Number(item.menu_item_id ?? item.id),
          quantity: item.quantity,
        })),
        deliveryAddress,
      },
      authHeaders
    );
    setOrderId(response.data.order_id);
    return response.data.order_id;
  };

  const handlePlaceOrder = async () => {
    if (!deliveryAddress.trim()) {
      Alert.alert('Delivery address', 'Please enter a delivery address.');
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const id = orderId ?? (await createOrder());
      const { data } = await axios.post(`${apiUrl}/chapa/initiate-payment`, { order_id: id }, authHeaders);
      if (data.paymentStatus === 'paid') {
        router.push('/SuccessScreen');
      } else {
        setCheckoutUrl(data.checkout_url);
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to place the order');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ask the server, which asks Chapa. It can take Chapa a moment to register the payment.
  const confirmPayment = async () => {
    if (isConfirming.current) return;
    isConfirming.current = true;
    setIsSubmitting(true);
    try {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const { data } = await axios.get(`${apiUrl}/chapa/verify-payment/${orderId}`, authHeaders);
        if (data.payment_status === 'paid') {
          router.push('/SuccessScreen');
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      Alert.alert('Payment not confirmed', 'We could not confirm your payment yet. If you were charged, press Place Order again to check.');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'The payment could not be checked. Press Place Order to try again.');
    } finally {
      isConfirming.current = false;
      setIsSubmitting(false);
    }
  };

  const renderItem = ({ item }) => (
    <StyledView className="flex-row items-center border-b border-gray-200 rounded-lg p-3">
      <Image source={{ uri: imageUrl(item.image) }} className="w-24 h-24 rounded-lg mr-3" />
      <StyledText className="text-lg font-bold flex-1">{item.name}</StyledText>
      <StyledText className="text-lg text-gray-600">x{item.quantity}</StyledText>
      <StyledText className="text-lg font-bold ml-4">{item.price * item.quantity} Br</StyledText>
    </StyledView>
  );

  const handleWebViewNavigationStateChange = ({ url }) => {
    if (url.includes('/chapa/payment-success')) {
      setCheckoutUrl(null);
      confirmPayment();
    } else if (url.includes('cancel')) {
      Alert.alert('Payment Canceled', 'Your payment was canceled.');
      setCheckoutUrl(null);
    }
  };

  if (checkoutUrl) {
    return (
      <WebView
        source={{ uri: checkoutUrl }}
        style={{ flex: 1 }}
        onNavigationStateChange={handleWebViewNavigationStateChange}
      />
    );
  }

  return (
    <StyledView className="flex-1 bg-white p-4">
      <StyledPressable onPress={() => router.back()} className="mb-4 mt-4">
        <MaterialIcons name="arrow-back" size={30} color="black" />
      </StyledPressable>

      <StyledText className="text-2xl font-bold mb-4">Order Summary</StyledText>

      <StyledView className="flex-1 h-80">
        <FlatList
          data={cartItems}
          keyExtractor={(item) => String(item.menu_item_id ?? item.id)}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
        />
      </StyledView>

      <StyledView className="flex-1 justify-around">
        <StyledView className="bg-white p-4 rounded-lg" style={{ boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' }}>
          <StyledText className="text-lg font-bold mb-2">Delivery Address</StyledText>
          <StyledTextInput
            className="border border-gray-300 rounded p-2 mb-4"
            placeholder="Enter delivery address"
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            editable={!orderId} // The order already has this address
          />
          <StyledView className="flex-row justify-between items-center">
            <StyledText className="text-lg font-bold">Total:</StyledText>
            <StyledText className="text-lg font-bold">{totalAmount} Br</StyledText>
          </StyledView>
        </StyledView>
      </StyledView>

      <StyledView className="absolute bottom-0 left-0 right-0 p-4">
        <StyledPressable
          className={`p-4 rounded-full flex flex-row justify-center items-center ${totalAmount > 0 ? 'bg-orange-500' : 'bg-gray-300'}`}
          disabled={totalAmount === 0 || isSubmitting}
          onPress={handlePlaceOrder}
        >
          <StyledText className="text-white font-bold text-xl">Place Order</StyledText>
        </StyledPressable>
      </StyledView>
    </StyledView>
  );
}