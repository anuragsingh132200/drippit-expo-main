import { router } from "expo-router";
import {
  Text,
  View,
  ActivityIndicator,
  Animated,
  Easing,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  AppState,
  BackHandler,
} from "react-native";
import { StyleSheet } from "react-native";
import { useState, useRef, useEffect } from "react";
import { Endpoints } from "@/constants/Endpoints";
import axios from "axios";
import { useSession } from "@/context/ctx";
import { saveToken, isTokenValid } from "@/services/local";
import { Feather } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import { useLocalSearchParams } from "expo-router";

export default function SignIn() {
  const { signIn, session, isLoading } = useSession();
  const params = useLocalSearchParams();
  const [identifier, setIdentifier] = useState(""); // Can be email or phone
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identifierError, setIdentifierError] = useState("");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email"); // Toggle between email and phone
  const [formLoading, setFormLoading] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const cardAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardAnimation, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.exp),
      }),
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        delay: 300,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!isLoading && session) {
      router.replace("/swipe");
    }
  }, [session, isLoading]);

  useEffect(() => {
    if (params.from === "guest") {
      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          router.replace("/welcome");
          return true;
        }
      );
      return () => backHandler.remove();
    }
  }, [params]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setIdentifierError("Email is required");
      return false;
    }
    if (!emailRegex.test(email)) {
      setIdentifierError("Please enter a valid email address");
      return false;
    }
    setIdentifierError("");
    return true;
  };

  const validatePhone = (phone: string) => {
    // Check if it contains only digits
    const digitsOnly = phone.replace(/\D/g, "");

    if (!phone) {
      setIdentifierError("Phone number is required");
      return false;
    }

    // Check if it's exactly 10 digits
    if (digitsOnly.length !== 10) {
      setIdentifierError("Enter a valid phone number");
      return false;
    }

    // Check if input contains only digits (no formatting)
    const digitsOnlyRegex = /^\d{10}$/;
    if (!digitsOnlyRegex.test(phone)) {
      setIdentifierError("Enter a valid phone number");
      return false;
    }

    console.log("Phone validation passed");
    setIdentifierError("");
    return true;
  };

  const validateIdentifier = (value: string) => {
    if (authMethod === "email") {
      return validateEmail(value);
    } else {
      return validatePhone(value);
    }
  };

  const handleEmailPasswordAuth = async () => {
    const isIdentifierValid = validateIdentifier(identifier);
    if (!isIdentifierValid || !password) {
      if (!password) {
        Alert.alert("Error", "Please enter your password");
      }
      return;
    }

    console.log("Starting authentication process...");
    setFormLoading(true);
    try {
      const url = Endpoints.USERS_LOGIN_EMAIL;
      const requestData: any = {
        password: password,
      };

      // Add the appropriate field based on authentication method
      if (authMethod === "email") {
        requestData.email = identifier;
      } else {
        // Clean phone number for API (remove all non-digits except +)
        const cleanPhone = identifier.replace(/[^\d+]/g, "");
        requestData.phone = cleanPhone;
      }

      const res = await axios.post(url, requestData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (res.status === 200) {
        console.log("Authentication successful!");
        const data = res.data;

        // Save both access and refresh tokens
        await saveToken(data.token, data.refresh_token);
        console.log("Tokens saved to local storage");

        // Update session
        signIn(data.token);
        console.log("Session updated with new token");

        // check if the token is valid
        const isValid = await isTokenValid();
        if (!isValid) {
          console.error("Token is invalid");
          Alert.alert("Error", "Session expired. Please log in again.");
          return;
        }
      }
    } catch (error: any) {
      console.error("Authentication failed!");
      console.error("Error details:", error);
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response
      ) {
        console.error("Error response:", error.response.data);
        console.error("Error status:", error.response.status);
        // Handle 401 status specifically
        if (error.response.status === 401) {
          const errorData = error.response.data;
          // Check for specific backend error messages
          if (errorData.message === "Invalid password") {
            Alert.alert("Error", "Incorrect password. Please try again.");
          } else if (errorData.message === "User not found") {
            Alert.alert(
              "Error",
              "User not found. Please check your credentials or sign up."
            );
          } else if (errorData.message) {
            // Show the specific message from backend
            Alert.alert("Error", errorData.message);
          } else {
            // Generic 401 error
            Alert.alert(
              "Error",
              "Invalid credentials. Please check your email/phone and password."
            );
          }
        } else if (error.response.status === 500) {
          Alert.alert("Error", "Server error. Please try again later.");
        } else {
          // Handle other status codes
          Alert.alert(
            "Error",
            error.response.data.error ||
              error.response.data.message ||
              "Failed to sign in. Please try again."
          );
        }
      } else if (error && typeof error === "object" && "message" in error) {
        console.error("Network or other error:", (error as any).message);
        Alert.alert(
          "Error",
          "Network error. Please check your connection and try again."
        );
      } else {
        Alert.alert("Error", "An unknown error occurred. Please try again.");
      }
    } finally {
      console.log("Authentication process completed");
      setFormLoading(false);
    }
  };

  const handleAuthMethodChange = (method: "email" | "phone") => {
    console.log(`Switching auth method from ${authMethod} to ${method}`);
    setAuthMethod(method);
    setIdentifier("");
    setIdentifierError("");
    console.log("Input cleared and error reset");
  };

  const handleForgotPassword = () => {
    console.log("Opening forgot password WebView...");
    setShowForgotPasswordModal(true);
  };

  if (isLoading) return null;
  if (session) return null; // Or a loading indicator

  return (
    <ImageBackground
      source={require("@/assets/images/Rectangle2541.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <Animated.View
            style={[
              styles.card,
              {
                transform: [
                  {
                    translateY: cardAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Animated.View style={{ opacity: fadeAnimation }}>
              <View style={styles.logoContainer}>
                <Image
                  source={require("@/assets/images/drippit-title.png")}
                  style={styles.logo}
                />
              </View>
              <TouchableOpacity
                onPress={() => {
                  router.navigate("/sign-up");
                }}
              >
                <Text style={styles.titleLight}>
                  Don't have an account?
                  <Text style={styles.title}> Signup</Text>{" "}
                </Text>
              </TouchableOpacity>

              {/* Auth Method Toggle */}
              <View style={styles.toggleContainer}>
                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    authMethod === "email" && styles.toggleButtonActive,
                  ]}
                  onPress={() => handleAuthMethodChange("email")}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      authMethod === "email" && styles.toggleTextActive,
                    ]}
                  >
                    Email
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    authMethod === "phone" && styles.toggleButtonActive,
                  ]}
                  onPress={() => handleAuthMethodChange("phone")}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      authMethod === "phone" && styles.toggleTextActive,
                    ]}
                  >
                    Phone
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    identifierError ? styles.inputError : null,
                  ]}
                  placeholder={
                    authMethod === "email" ? "Email" : "Phone Number"
                  }
                  placeholderTextColor="#9CA3AF"
                  keyboardType={
                    authMethod === "email" ? "email-address" : "numeric"
                  }
                  value={identifier}
                  onChangeText={(text) => {
                    if (authMethod === "phone") {
                      // Only allow digits for phone input
                      const digitsOnly = text.replace(/\D/g, "");

                      // Limit to 10 digits maximum
                      const limitedText = digitsOnly.slice(0, 10);

                      setIdentifier(limitedText);
                      validateIdentifier(limitedText);
                    } else {
                      setIdentifier(text);
                      validateIdentifier(text);
                    }
                  }}
                  autoCapitalize="none"
                  maxLength={authMethod === "phone" ? 10 : undefined}
                />
              </View>
              {identifierError ? (
                <Text style={styles.errorText}>{identifierError}</Text>
              ) : null}

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.passwordToggle}
                >
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={20}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotPasswordContainer}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>

              <Text style={styles.terms}>
                I agree to the <Text style={styles.link}>Terms of Use</Text> &{" "}
                <Text style={styles.link}>Privacy Policy</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.continueButton,
                  isLoading && styles.continueButtonDisabled,
                ]}
                onPress={handleEmailPasswordAuth}
                disabled={isLoading}
              >
                <Text style={styles.continueText}>Sign In</Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </KeyboardAvoidingView>

        <Modal transparent visible={isLoading} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#F9FAFB" />
              <Text style={styles.loadingText}>Signing in...</Text>
            </View>
          </View>
        </Modal>

        {/* Forgot Password WebView Modal */}
        <Modal visible={showForgotPasswordModal} animationType="slide">
          <SafeAreaView style={styles.webViewContainer}>
            <View style={styles.webViewHeader}>
              <TouchableOpacity
                onPress={() => setShowForgotPasswordModal(false)}
                style={styles.closeButton}
              >
                <Feather name="x" size={24} color="#030712" />
              </TouchableOpacity>
              <Text style={styles.webViewTitle}>Reset Password</Text>
              <View style={styles.headerSpacer} />
            </View>
            <WebView
              source={{ uri: Endpoints.USERS_FORGOT_PASSWORD }}
              style={styles.webView}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.webViewLoading}>
                  <ActivityIndicator size="large" color="#030712" />
                  <Text style={styles.webViewLoadingText}>Loading...</Text>
                </View>
              )}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error("WebView error: ", nativeEvent);
                Alert.alert(
                  "Error",
                  "Failed to load the forgot password page. Please try again."
                );
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error("WebView HTTP error: ", nativeEvent);
                if (nativeEvent.statusCode >= 400) {
                  Alert.alert("Error", "Server error. Please try again later.");
                }
              }}
              onNavigationStateChange={(navState) => {
                // Log navigation changes for debugging
                console.log("WebView navigation:", navState.url);

                // Optionally close modal if user completes password reset
                // You can check for specific URLs that indicate completion
                if (
                  navState.url.includes("password-reset-success") ||
                  navState.url.includes("reset-complete")
                ) {
                  setShowForgotPasswordModal(false);
                  Alert.alert(
                    "Success",
                    "Password reset instructions have been sent to your email."
                  );
                }
              }}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: "#F9FAFB",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 32,
  },
  logoContainer: {
    alignItems: "flex-start",
  },
  logo: {
    width: 100,
    height: 60,
    resizeMode: "contain",
  },
  title: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: -14,
    marginBottom: 14,
    color: "#030712",
    textAlign: "left",
  },
  titleLight: {
    color: "#6B7280",
    fontWeight: "400",
    marginBottom: 14,
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  toggleButtonActive: {
    backgroundColor: "#030712",
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  toggleTextActive: {
    color: "#F9FAFB",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    marginBottom: 16,
    padding: 4,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: "#030712",
  },
  terms: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
    lineHeight: 20,
    textAlign: "left",
  },
  link: {
    color: "#030712",
    textDecorationLine: "underline",
  },
  continueButton: {
    backgroundColor: "#030712",
    padding: 16,
    borderRadius: 50,
    alignItems: "center",
    marginTop: 8,
  },
  continueButtonDisabled: {
    opacity: 0.7,
  },
  continueText: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(3, 7, 18, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContainer: {
    backgroundColor: "rgba(3, 7, 18, 0.8)",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "500",
  },
  passwordToggle: {
    padding: 10,
  },
  inputError: {
    borderColor: "#EF4444",
    borderWidth: 1,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 12,
    marginTop: -12,
    marginBottom: 8,
    marginLeft: 4,
  },
  forgotPasswordContainer: {
    alignItems: "flex-start",
    marginBottom: 16,
  },
  forgotPasswordText: {
    color: "#030712",
    fontSize: 13,
    textDecorationLine: "underline",
  },
  // WebView Modal Styles
  webViewContainer: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  webViewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
  },
  webViewTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#030712",
  },
  headerSpacer: {
    width: 40, // Same width as close button for centering
  },
  webView: {
    flex: 1,
  },
  webViewLoading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  webViewLoadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6B7280",
  },
});
