import React, { useState, useRef, useEffect } from "react";
import {
  Text,
  View,
  Animated,
  StatusBar,
  ImageBackground,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  InteractionManager,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  isTokenValid,
  isRefreshTokenExpired,
  getToken,
  decodeJWT,
} from "@/services/local";
import { refreshAccessToken } from "@/services/auth";
import { useSession } from "@/context/ctx";

const { width, height } = Dimensions.get("window");

export default function WelcomeScreen() {
  const [showLoginText, setShowLoginText] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const { session, isLoading, signIn, signInAsGuest } = useSession();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(() => setShowLoginText(true), 2000);
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function checkSession() {
      const valid = await isTokenValid();
      if (valid) {
        if (isMounted) {
          setCheckingSession(false);
          InteractionManager.runAfterInteractions(() => {
            router.replace("/swipe");
          });
        }
        return;
      }
      const { refreshToken } = await getToken();
      if (refreshToken) {
        // Check if refresh token is valid
        const isRefreshExpired = await isRefreshTokenExpired();
        if (isRefreshExpired) {
          console.log("Refresh token expired, redirecting to login");
          if (isMounted) {
            setCheckingSession(false);
            InteractionManager.runAfterInteractions(() => {
              router.replace("/sign-in");
            });
          }
          return;
        }
        const decoded = decodeJWT(refreshToken);
        const now = Math.floor(Date.now() / 1000);
        if (decoded && decoded.exp && decoded.exp > now) {
          try {
            const newToken = await refreshAccessToken();
            if (isMounted) {
              signIn(newToken); // <-- update session context!
              setCheckingSession(false);
              InteractionManager.runAfterInteractions(() => {
                router.replace("/swipe");
              });
            }
            return;
          } catch (e) {
            console.error("Failed to refresh access token:", e);
          }
        }
      }
      if (isMounted) setCheckingSession(false);
    }
    checkSession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (isLoading) return; // Wait for session to load

    if (session) {
      InteractionManager.runAfterInteractions(() => {
        router.replace("/swipe");
      });
    } else {
      // If no session, you can optionally try to refresh here if you want
      // but ideally, your context/session logic should handle this
      setCheckingSession(false);
    }
  }, [session, isLoading]);

  if (isLoading || checkingSession) {
    return null; // or splash/loading
  }

  const handleGuestMode = async () => {
    // Reset tutorial for guest users
    // await TutorialService.resetTutorial();
    signInAsGuest();
    router.replace("/swipe");
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ImageBackground
        source={require("@/assets/images/Rectangle2541.png")}
        style={styles.background}
        resizeMode="cover"
      >
        <LinearGradient
          colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.3)", "rgba(0,0,0,0.6)"]}
          style={styles.gradient}
        >
          <Animated.View
            style={[
              styles.content,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <View style={styles.logoContainer}>
              <Text style={styles.logo}>Swipe. Match. Slay.</Text>
              <Text style={styles.description}>
                Discover Your Style, One Swipe At A Time
              </Text>
            </View>
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.loginButtonContainer,
                  { justifyContent: "center", alignItems: "center" },
                ]}
                onPress={() => router.navigate("/sign-in")}
              >
                <Text style={styles.loginText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  router.navigate("/sign-up");
                }}
              >
                <Text style={styles.createAccount}>or create account</Text>
              </TouchableOpacity>

              {/* Add Guest Mode Button */}
              <TouchableOpacity
                style={styles.guestButtonContainer}
                onPress={handleGuestMode}
              >
                <Text style={styles.guestText}>Continue as Guest</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  gradient: {
    flex: 1,
    justifyContent: "center",
  },
  content: {
    justifyContent: "space-between",
    paddingVertical: 60,
    height: "100%",
  },
  logoContainer: {
    alignItems: "center",
    padding: 20,
    marginTop: height * 0.4,
  },
  logo: {
    fontSize: 42,
    fontWeight: "600",
    color: "#F9FAFB",
    marginBottom: 16,
    fontFamily: "Didot",
    textAlign: "center",
    letterSpacing: 1,
  },
  description: {
    fontSize: 16,
    color: "#F9FAFB",
    textAlign: "center",
    lineHeight: 24,
    opacity: 0.9,
    paddingHorizontal: 20,
    fontFamily: "System",
    letterSpacing: 0.5,
  },
  buttonContainer: {
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  loginButtonContainer: {
    backgroundColor: "#F9FAFB",
    width: "100%",
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingLeft: 4,
    overflow: "hidden",
    position: "relative",
  },
  createAccount: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    color: "#fff",
  },
  loginText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#030712",
    position: "absolute",
    width: "100%",
    textAlign: "center",
    fontFamily: "System",
  },
  guestButtonContainer: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#F9FAFB",
    width: "100%",
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  guestText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#F9FAFB",
    fontFamily: "System",
  },
});
