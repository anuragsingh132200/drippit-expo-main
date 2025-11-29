import React, { useRef } from "react";
import { CartProvider } from "./context/CartContext";
import {
  NavigationContainer,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import SignIn from "./app/sign-in";
import Otp from "./app/otp";
import SavedItemScreen from "./app/(app)/utils/savedItems";
import PaymentScreen from "./app/(app)/utils/payments";
import ProfileScreen from "./app/(app)/profile";
import CartScreen from "./app/(app)/products/cart";
import RecentOrdersScreen from "./app/(app)/orders/recentOrder";
import ClosetScreen from "./app/(app)/closet";
import SwipeScreen from "./app/(app)/swipe";
import ProductDetails from "./app/(app)/products/details";
import ComingSoon from "./app/(app)/coming-soon";
import { useBackHandler } from "@react-native-community/hooks";
import { BackHandler, ToastAndroid } from "react-native";

const Stack = createStackNavigator();

export default function App() {
  const navigationRef = useNavigationContainerRef();
  const lastBackPress = useRef(0);

  useBackHandler(() => {
    if (navigationRef.canGoBack()) {
      // Let the navigation handle the back action if there's a history
      return false;
    }

    const now = Date.now();
    if (now - lastBackPress.current < 2000) {
      BackHandler.exitApp(); // Exit the app if pressed twice within 2 seconds
      return true; // Handle the event
    }
    lastBackPress.current = now;
    ToastAndroid.show("Press back again to exit", ToastAndroid.SHORT);
    return true; // Handle the event
  });

  return (
    <CartProvider>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName="SignIn"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="SignIn" component={SignIn} />
          <Stack.Screen name="Otp" component={Otp} />
          <Stack.Screen name="SavedItemScreen" component={SavedItemScreen} />
          <Stack.Screen name="PaymentScreen" component={PaymentScreen} />
          <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
          <Stack.Screen name="CartScreen" component={CartScreen} />
          <Stack.Screen
            name="RecentOrdersScreen"
            component={RecentOrdersScreen}
          />
          <Stack.Screen name="ClosetScreen" component={ClosetScreen} />
          <Stack.Screen name="SwipeScreen" component={SwipeScreen} />
          <Stack.Screen name="ProductDetails" component={ProductDetails} />
          <Stack.Screen name="ComingSoon" component={ComingSoon} />
        </Stack.Navigator>
      </NavigationContainer>
    </CartProvider>
  );
}
