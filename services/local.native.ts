import * as SecureStore from "expo-secure-store";
import { useState } from "react";

export function decodeJWT(token: string): any {
  if (!token) return null;
  const payload = token.split(".")[1];
  try {
    if (typeof atob === "function") {
      return JSON.parse(atob(payload));
    } else {
      return JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
    }
  } catch (e) {
    return null;
  }
}

async function saveToken(token: string, refreshToken?: string) {
  await SecureStore.setItemAsync("drippit.token.value", token);
  if (refreshToken) {
    await SecureStore.setItemAsync("drippit.refresh_token.value", refreshToken);
    // console.log('Saved refresh token:', refreshToken);
  }
  const decoded = decodeJWT(token);
  if (decoded && decoded.exp) {
    await SecureStore.setItemAsync(
      "drippit.token.expiry",
      decoded.exp.toString()
    );
  }
}

async function getToken(): Promise<{
  value: string | null;
  refreshToken: string | null;
}> {
  const tokenValue = await SecureStore.getItemAsync("drippit.token.value");
  const refreshToken = await SecureStore.getItemAsync(
    "drippit.refresh_token.value"
  );
  return {
    value: tokenValue,
    refreshToken,
  };
}

async function getTokenExpiry(): Promise<number | null> {
  const expiry = await SecureStore.getItemAsync("drippit.token.expiry");
  return expiry ? parseInt(expiry, 10) : null;
}

async function isTokenExpired(): Promise<boolean> {
  const expiry = await getTokenExpiry();
  if (!expiry) return true;
  const now = Math.floor(Date.now() / 1000);
  return now >= expiry;
}

async function isRefreshTokenExpired(): Promise<boolean> {
  const refreshToken = await SecureStore.getItemAsync(
    "drippit.refresh_token.value"
  );
  if (!refreshToken) return true;
  const decoded = decodeJWT(refreshToken);
  if (!decoded || !decoded.exp) return true;
  const now = Math.floor(Date.now() / 1000);
  return now >= decoded.exp;
}

async function isTokenValid() {
  const token = await getToken();
  if (!token.value) {
    return false;
  }
  const decoded = decodeJWT(token.value);
  if (!decoded || !decoded.exp) return false;
  const now = Math.floor(Date.now() / 1000);
  return decoded.exp > now;
}

async function addToCart(item: string) {
  const [cart, setCart] = useState<{ CURRENT_ITEMS: string[] }>({
    CURRENT_ITEMS: [],
  });
  getCart().then((cartRes) => {
    setCart({
      CURRENT_ITEMS: [...JSON.parse(cartRes as string).CURRENT_ITEMS, item],
    });
  });
  await saveCart(JSON.stringify(cart));
}

async function removeFromCart(itemId: string) {
  const [cart, setCart] = useState<{ CURRENT_ITEMS: string[] }>({
    CURRENT_ITEMS: [],
  });
  getCart().then((cartRes) => {
    setCart({
      CURRENT_ITEMS: JSON.parse(cartRes as string).CURRENT_ITEMS.filter(
        (item: any) => item.id !== itemId
      ),
    });
  });
  await saveCart(JSON.stringify(cart));
}

async function saveCart(cart: string) {
  await SecureStore.setItemAsync("drippit.cart", cart);
}

async function getCart() {
  return (
    (await SecureStore.getItemAsync("drippit.cart")) ||
    JSON.stringify({ CURRENT_ITEMS: [] })
  );
}

async function clearTokens() {
  await SecureStore.deleteItemAsync("drippit.token.value");
  await SecureStore.deleteItemAsync("drippit.refresh_token.value");
  await SecureStore.deleteItemAsync("drippit.token.expiry");
}

const TUTORIAL_SHOWN_KEY = 'TUTORIAL_SHOWN';

const TutorialService = {
  async isTutorialShown(): Promise<boolean> {
    try {
      const value = await SecureStore.getItemAsync(TUTORIAL_SHOWN_KEY);
      return value === 'true';
    } catch (error) {
      console.error('Error checking tutorial status:', error);
      return false;
    }
  },

  async markTutorialAsShown(): Promise<void> {
    try {
      await SecureStore.setItemAsync(TUTORIAL_SHOWN_KEY, 'true');
    } catch (error) {
      console.error('Error marking tutorial as shown:', error);
    }
  },

  async resetTutorial(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(TUTORIAL_SHOWN_KEY);
    } catch (error) {
      console.error('Error resetting tutorial:', error);
    }
  }
}; 

export {
  saveToken,
  getToken,
  isTokenValid,
  addToCart,
  removeFromCart,
  saveCart,
  getCart,
  clearTokens,
  getTokenExpiry,
  isRefreshTokenExpired,
  isTokenExpired,
  TutorialService,
};
