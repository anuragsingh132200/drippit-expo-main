import { Redirect, Stack, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import axios from "axios";
import {
  decodeJWT,
  isTokenExpired,
  getToken,
  clearTokens,
  isRefreshTokenExpired,
} from "@/services/local";
import { useSession } from "@/context/ctx";
import { refreshAccessToken } from "@/services/auth";

export default function AppLayout() {
  const { session, isLoading, signOut, signIn, isSigningOut, isGuest } =
    useSession();
  const pathname = usePathname();

  // Migration: force logout and clear storage if user is in old format
  useEffect(() => {
    async function checkUserMigration() {
      if (session) {
        const decoded = decodeJWT(session);
        if (decoded?.public_id && decoded.public_id.includes("@")) {
          await clearTokens();
          signOut();
        }
      }
    }
    checkUserMigration();
  }, [session]);

  // Axios interceptor setup (moved from App.tsx)
  useEffect(() => {
    const reqInterceptor = axios.interceptors.request.use(
      async (config) => {
        if (isSigningOut) {
          return Promise.reject(new Error("Signing out in progress"));
        }
        // Check token expiry before attaching
        if (await isTokenExpired()) {
          // Optionally, trigger refresh logic here or block request
          // return Promise.reject(new Error('Token expired'));
        }
        const tokenInfo = await getToken();
        if (tokenInfo.value) {
          config.headers["x-access-token"] = tokenInfo.value;
          config.headers["Authentication"] = "Bearer " + tokenInfo.value;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    const resInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (isSigningOut) {
          return Promise.reject(new Error("Signing out in progress"));
        }
        const originalRequest = error.config;
        if (
          error.response &&
          (error.response.status === 401 || error.response.status === 498) &&
          !originalRequest._retry
        ) {
          originalRequest._retry = true;
          try {
            // Use isRefreshTokenExpired to check validity
            const refreshExpired = await isRefreshTokenExpired();
            if (!refreshExpired) {
              console.log(
                "[RES INTERCEPTOR] Received",
                error.response.status,
                "- attempting to refresh token..."
              );
              const newToken = await refreshAccessToken();
              if (newToken) {
                signIn(newToken); // Update session context after refresh
                originalRequest.headers["x-access-token"] = newToken;
                originalRequest.headers["Authentication"] =
                  "Bearer " + newToken;
                return axios(originalRequest);
              }
            } else {
              // Refresh token expired, sign out
              signOut();
              return Promise.reject(new Error("Refresh token expired"));
            }
          } catch (refreshError) {
            signOut();
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    // Cleanup interceptors on unmount
    return () => {
      axios.interceptors.request.eject(reqInterceptor);
      axios.interceptors.response.eject(resInterceptor);
    };
  }, []);

  if (isLoading) {
    return null;
  }

  // Allow access if user is authenticated OR is a guest
  if (!session && !isGuest && pathname !== "/welcome") {
    return <Redirect href="/welcome" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="onboarding/pricePreferences" />
      <Stack.Screen name="onboarding/measurements" />
      {/* <Stack.Screen name="onboarding/notifications" /> */}
      <Stack.Screen name="onboarding/brands" />
      <Stack.Screen name="onboarding/final" />
      <Stack.Screen name="products/details" />
      <Stack.Screen name="products/cart" />
      <Stack.Screen name="products/search" />
      <Stack.Screen name="utils/allAddress" />
      <Stack.Screen name="utils/addNewAddress" />
      <Stack.Screen name="utils/savedItems" />
      <Stack.Screen name="utils/payments" />
      <Stack.Screen name="orders/orderSummary" />
      <Stack.Screen name="orders/cancelOrder" />
      <Stack.Screen name="orders/recentOrder" />
      <Stack.Screen name="index" />
      <Stack.Screen name="swipe" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="closet" />
      <Stack.Screen name="coming-soon" />
    </Stack>
  );
}
