import AsyncStorage from "@react-native-async-storage/async-storage";

export function decodeJWT(token: string): any {
  if (!token) return null;
  const payload = token.split(".")[1];
  try {
    return JSON.parse(atob(payload));
  } catch (e) {
    return null;
  }
}

async function saveToken(token: string, refreshToken?: string) {
  await AsyncStorage.setItem("drippit.token.value", token);
  if (refreshToken) {
    await AsyncStorage.setItem("drippit.refresh_token.value", refreshToken);
    // console.log('Saved refresh token:', refreshToken);
  }
  const decoded = decodeJWT(token);
  if (decoded && decoded.exp) {
    await AsyncStorage.setItem("drippit.token.expiry", decoded.exp.toString());
  }
}

async function getToken(): Promise<{
  value: string | null;
  refreshToken: string | null;
}> {
  const tokenValue = await AsyncStorage.getItem("drippit.token.value");
  const refreshToken = await AsyncStorage.getItem(
    "drippit.refresh_token.value"
  );
  return {
    value: tokenValue,
    refreshToken,
  };
}

async function getTokenExpiry(): Promise<number | null> {
  const expiry = await AsyncStorage.getItem("drippit.token.expiry");
  return expiry ? parseInt(expiry, 10) : null;
}

async function isTokenExpired(): Promise<boolean> {
  const expiry = await getTokenExpiry();
  if (!expiry) return true;
  const now = Math.floor(Date.now() / 1000);
  return now >= expiry;
}

async function isRefreshTokenExpired(): Promise<boolean> {
  const refreshToken = await AsyncStorage.getItem(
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

// Remove addToCart and removeFromCart functions as they are now handled by CartContext

async function saveCart(cart: string) {
  await AsyncStorage.setItem("drippit.cart", cart);
}

async function getCart() {
  const cart = await AsyncStorage.getItem("drippit.cart");
  return cart ? JSON.parse(cart) : { CURRENT_ITEMS: [] };
}

async function clearTokens() {
  await AsyncStorage.removeItem("drippit.token.value");
  await AsyncStorage.removeItem("drippit.refresh_token.value");
  await AsyncStorage.removeItem("drippit.token.expiry");
}

const TUTORIAL_SHOWN_KEY = 'TUTORIAL_SHOWN';

const TutorialService = {
  async isTutorialShown(): Promise<boolean> {
    try {
      const value = await AsyncStorage.getItem(TUTORIAL_SHOWN_KEY);
      return value === 'true';
    } catch (error) {
      console.error('Error checking tutorial status:', error);
      return false;
    }
  },

  async markTutorialAsShown(): Promise<void> {
    try {
      await AsyncStorage.setItem(TUTORIAL_SHOWN_KEY, 'true');
    } catch (error) {
      console.error('Error marking tutorial as shown:', error);
    }
  },

  async resetTutorial(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TUTORIAL_SHOWN_KEY);
    } catch (error) {
      console.error('Error resetting tutorial:', error);
    }
  }
}; 


export {
  saveToken,
  getToken,
  isTokenValid,
  saveCart,
  getCart,
  clearTokens,
  getTokenExpiry,
  isRefreshTokenExpired,
  isTokenExpired,
  TutorialService,
};
