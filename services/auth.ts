import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import {
  getToken,
  saveToken,
  decodeJWT,
  isTokenExpired,
} from "@/services/local";

/**
 * Calls the refresh endpoint to get a new access token using the stored refresh token.
 * Updates the stored access token and returns the new token.
 * Throws if refresh fails or no refresh token is available.
 */
export async function refreshAccessToken() {
  console.log(
    "refreshAccessToken called: attempting to refresh access token using refresh token"
  );
  // Only refresh if the access token is expired
  if (!(await isTokenExpired())) {
    const { value } = await getToken();
    console.log(
      "refreshAccessToken: Access token is still valid, returning existing token"
    );
    return value;
  }
  const { refreshToken } = await getToken();
  if (!refreshToken) throw new Error("No refresh token available");

  // Decode and check refresh token
  const decoded = decodeJWT(refreshToken);
  if (!decoded || decoded.type !== "refresh") {
    console.error(
      "refreshAccessToken: Provided token is not a valid refresh token"
    );
    throw new Error("Invalid refresh token type");
  }
  const now = Math.floor(Date.now() / 1000);
  if (!decoded.exp || decoded.exp <= now) {
    console.error("refreshAccessToken: Refresh token is expired");
    throw new Error("Refresh token expired");
  }

  const res = await axios.post(
    Endpoints.AUTH_REFRESH,
    {},
    { headers: { "x-refresh-token": refreshToken } }
  );
  if (res.status === 200 && res.data.token) {
    // Save the new access token, keep the same refresh token
    await saveToken(res.data.token, refreshToken);
    return res.data.token;
  }
  throw new Error("Failed to refresh token");
}
