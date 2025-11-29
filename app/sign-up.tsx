import { Endpoints } from "@/constants/Endpoints";
import { Feather } from "@expo/vector-icons";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useRef, useEffect } from "react";
import {
  Animated,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  View,
  Text,
  Image,
  BackHandler,
} from "react-native";
import { useSession } from "@/context/ctx";
import { saveToken } from "@/services/local";

export default function SignUp() {
  const { signIn } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const params = useLocalSearchParams();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (params.from === "guest") {
      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          router.replace({
            pathname: "/sign-in",
            params: {
              from: "guest",
            },
          });
          return true;
        }
      );
      return () => backHandler.remove();
    }
  }, [params]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError("Email is required");
      return false;
    }
    if (!emailRegex.test(email)) {
      setEmailError("Please enter a valid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  const validatePassword = (password: string) => {
    if (!password) {
      setPasswordError("Password is required");
      return false;
    }

    const errors = [];

    if (password.length < 8) {
      errors.push("at least 8 characters");
    }
    if (!/[A-Z]/.test(password)) {
      errors.push("one uppercase letter");
    }
    if (!/[a-z]/.test(password)) {
      errors.push("one lowercase letter");
    }
    if (!/[0-9]/.test(password)) {
      errors.push("one number");
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push("one special character");
    }

    if (errors.length > 0) {
      setPasswordError(`Password must contain ${errors.join(", ")}`);
      return false;
    }

    setPasswordError("");
    return true;
  };

  const validatePhone = (phone: string) => {
    const phoneDigits = phone.replace(/\D/g, "");

    if (!phone) {
      setPhoneError("Phone number is required");
      return false;
    }
    if (phoneDigits.length !== 10) {
      setPhoneError("Phone number must be 10 digits");
      return false;
    }
    // if (!/^[6-9]/.test(phoneDigits)) {
    //   setPhoneError("Phone number must start with 6, 7, 8, or 9");
    //   return false;
    // }

    setPhoneError("");
    return true;
  };

  const validateConfirmPassword = (
    password: string,
    confirmPassword: string
  ) => {
    if (!confirmPassword) {
      setConfirmPasswordError("Please confirm your password");
      return false;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      return false;
    }
    setConfirmPasswordError("");
    return true;
  };

  const handleSignUp = async () => {
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isPhoneValid = validatePhone(phone);
    const isConfirmPasswordValid = validateConfirmPassword(
      password,
      confirmPassword
    );

    if (
      !name ||
      !isEmailValid ||
      !isPhoneValid ||
      !isPasswordValid ||
      !isConfirmPasswordValid
    ) {
      if (!name) {
        Alert.alert("Error", "Please enter your name");
      }
      return;
    }

    setIsLoading(true);
    axios
      .post(Endpoints.USERS_CREATE_USER, {
        name,
        email,
        phone,
        meta: {
          key: password,
          COUNTRY_CODE: "+91",
          profileImage: `https://api.dicebear.com/9.x/lorelei/svg?seed=${Math.random()
            .toString(36)
            .substring(
              7
            )}&flip=false&scale=100&earringsProbability=50&glassesProbability=50&hairProbability=100&featuresProbability=100`,
          CREATED_AT: new Date().toISOString(),
        },
      })
      .then(async (res) => {
        if (res.data.status === false) {
          Alert.alert("Error", res.data.message || "Failed to create account");
          setIsLoading(false);
          return;
        }

        console.info(res.data);
        setIsLoading(false);
        await saveToken(res.data.token, res.data.refresh_token);
        signIn(res.data.token);
        router.navigate({
          pathname: "/onboarding/pricePreferences",
          params: {
            userId: res.data.user.id,
            meta_str: JSON.stringify(res.data.user.meta),
          },
        });
      })
      .catch((err) => {
        setIsLoading(false);
        console.error(err);

        // Handle specific error cases
        if (err.response) {
          const { status, data } = err.response;

          switch (status) {
            case 400:
              Alert.alert("Error", data.message || "Missing required fields");
              break;
            case 409:
              if (data.message.includes("phone")) {
                setPhoneError("Phone number already registered");
              } else if (data.message.includes("email")) {
                setEmailError("Email already registered");
              } else {
                Alert.alert("Error", data.message);
              }
              break;
            case 500:
              Alert.alert("Error", "Server error. Please try again later.");
              break;
            default:
              Alert.alert(
                "Error",
                "Failed to create account. Please try again."
              );
          }
        } else {
          Alert.alert(
            "Error",
            "Network error. Please check your connection and try again."
          );
        }
      });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          <View style={styles.logoContainer}>
            <Image
              source={require("@/assets/images/drippit-title.png")}
              style={styles.logo}
            />
          </View>

          <Text style={styles.title}>Create an Account</Text>

          <View style={styles.inputContainer}>
            <Feather
              name="user"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="Name"
              keyboardType="default"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputContainer}>
            <Feather
              name="phone"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, phoneError ? styles.inputError : null]}
              placeholder="Phone"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                validatePhone(text);
              }}
              maxLength={10}
              autoCapitalize="none"
            />
          </View>
          {phoneError ? (
            <Text style={styles.errorText}>{phoneError}</Text>
          ) : null}

          <View style={styles.inputContainer}>
            <Feather
              name="mail"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, emailError ? styles.inputError : null]}
              placeholder="Email"
              keyboardType="email-address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                validateEmail(text);
              }}
              autoCapitalize="none"
            />
          </View>
          {emailError ? (
            <Text style={styles.errorText}>{emailError}</Text>
          ) : null}

          <View style={styles.inputContainer}>
            <Feather
              name="lock"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, passwordError ? styles.inputError : null]}
              placeholder="Password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                validatePassword(text);
              }}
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
          {passwordError ? (
            <Text style={styles.errorText}>{passwordError}</Text>
          ) : null}

          <View style={styles.inputContainer}>
            <Feather
              name="lock"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={[
                styles.input,
                confirmPasswordError ? styles.inputError : null,
              ]}
              placeholder="Confirm Password"
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                validateConfirmPassword(password, text);
              }}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              style={styles.passwordToggle}
            >
              <Feather
                name={showConfirmPassword ? "eye-off" : "eye"}
                size={20}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          {confirmPasswordError ? (
            <Text style={styles.errorText}>{confirmPasswordError}</Text>
          ) : null}

          <Text style={styles.terms}>
            By signing up, I agree to the{" "}
            <Text style={styles.link}>Terms of Use</Text> &{" "}
            <Text style={styles.link}>Privacy Policy</Text>
          </Text>

          <TouchableOpacity
            style={styles.signupButton}
            onPress={handleSignUp}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.signupText}>Sign Up</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => {
              router.navigate({
                pathname: "/sign-in",
                params: {
                  from: "guest",
                },
              });
            }}
          >
            <Text style={styles.loginLinkText}>
              Already have an account? <Text style={styles.link}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  content: {
    padding: 20,
  },
  logoContainer: {
    alignItems: "center",
    // marginLeft: -40,
    // marginBottom: -40,
  },
  logo: {
    width: 200,
    height: 120,
    resizeMode: "contain",
    // backgroundColor: 'transparent', // Ensure no background
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 20,
    color: "#000",
  },
  inputContainer: {
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
  },
  inputIcon: {
    padding: 10,
  },
  input: {
    flex: 1,
    padding: 15,
    fontSize: 16,
    color: "#000",
  },
  passwordToggle: {
    padding: 10,
  },
  terms: {
    textAlign: "center",
    color: "#666",
    marginBottom: 20,
  },
  link: {
    color: "#000",
    fontWeight: "500",
  },
  signupButton: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 25,
    alignItems: "center",
  },
  signupText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  loginLink: {
    marginTop: 20,
    alignItems: "center",
  },
  loginLinkText: {
    fontSize: 14,
    color: "#666",
  },
  inputError: {
    borderColor: "#EF4444",
    borderWidth: 1,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 12,
    marginTop: -16,
    marginBottom: 8,
    marginLeft: 4,
  },
});
