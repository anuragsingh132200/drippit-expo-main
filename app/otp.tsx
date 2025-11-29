import { Endpoints } from "@/constants/Endpoints";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useRef, useEffect } from "react";
import { useSession } from "@/context/ctx";
import {
  StyleSheet,
  TextInput,
  Text,
  Animated,
  ImageBackground,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from "react-native";
import { saveToken } from "@/services/local";

export default function Otp() {
  const { signIn } = useSession();
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const inputs = useRef<Array<TextInput | null>>([]);
  const cardAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;
  const params = useLocalSearchParams();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardAnimation, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 800,
        delay: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value !== "" && index < 3) {
      inputs.current[index + 1]?.focus();
    }
    if (value === "" && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleOtpAuth = async () => {
    setIsLoading(true);
    try {
      const url = Endpoints.USERS_LOGIN_OTP_VALIDATE;
      const res = await axios.post(url, {
        otp_rid: params.request_id,
        _otp: otp.join(""),
      });

      if (res.status === 200) {
        console.info(res.data);
        signIn(res.data.token);
        saveToken(res.data.token, res.data.refresh_token).then(() =>
          console.info("Tokens saved")
        );
        router.replace({
          pathname: "/swipe",
          params: {
            userId: res.data.user_id,
            is_cached: JSON.stringify(false),
            cache_str: JSON.stringify({}),
          },
        });
      } else {
        router.navigate("/welcome");
      }
    } catch (error) {
      console.error(error);
      router.navigate("/welcome");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("@/assets/images/Rectangle2541.png")}
      style={styles.background}
      resizeMode="stretch"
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
              <Text style={styles.title}>Verify the OTP</Text>

              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(ref) => (inputs.current[index] = ref)}
                    style={styles.otpInput}
                    keyboardType="numeric"
                    maxLength={1}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={({ nativeEvent }) => {
                      if (
                        nativeEvent.key === "Backspace" &&
                        digit === "" &&
                        index > 0
                      ) {
                        inputs.current[index - 1]?.focus();
                      }
                    }}
                  />
                ))}
              </View>

              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>Didn't receive OTP?</Text>
                <TouchableOpacity>
                  <Text style={styles.resendLink}>Resend Code</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.verifyButton,
                  isLoading && styles.verifyButtonDisabled,
                ]}
                onPress={() => {
                  handleOtpAuth();
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#F9FAFB" />
                ) : (
                  <Text style={styles.verifyText}>Verify</Text>
                )}
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#030712",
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
    marginBottom: 6,
    // marginBottom: 0,
  },
  logo: {
    width: 100,
    height: 60,
    resizeMode: "contain",
    // backgroundColor: 'transparent', // Ensure no background
  },

  title: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: -14,
    marginBottom: 14,
    color: "#030712",
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  otpInput: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    textAlign: "center",
    fontSize: 24,
    fontWeight: "600",
    color: "#030712",
  },
  resendContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 4,
  },
  resendText: {
    color: "#6B7280",
    fontSize: 14,
  },
  resendLink: {
    color: "#030712",
    textDecorationLine: "underline",
    fontWeight: "500",
    fontSize: 14,
  },
  verifyButton: {
    backgroundColor: "#030712",
    padding: 16,
    borderRadius: 50,
    alignItems: "center",
    marginTop: 8,
  },
  verifyButtonDisabled: {
    opacity: 0.7,
  },
  verifyText: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "600",
  },
});
