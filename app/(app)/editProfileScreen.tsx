import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Image,
  Alert,
  Modal,
  ScrollView,
} from "react-native";
import React, { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import * as ImagePicker from "expo-image-picker";
import { useSession } from "@/context/ctx";

const { width } = Dimensions.get("window");

export default function EditProfileScreen() {
  const { userId } = useLocalSearchParams();
  const { session, signOut } = useSession();
  const CURRENT_TOKEN = session as string;

  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showLogoutConfirmModal, setShowLogoutConfirmModal] = useState(false);
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [showEmailExistsModal, setShowEmailExistsModal] = useState(false);
  const [showPhoneExistsModal, setShowPhoneExistsModal] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        // console.log('Fetching user data. CURRENT_TOKEN:', CURRENT_TOKEN);
        const res = await axios.get(
          `${Endpoints.USERS_RETRIEVE_USER}/${userId}`,
          {
            headers: {
              "x-access-token": CURRENT_TOKEN,
              Authentication: `Basic ${CURRENT_TOKEN}`,
            },
          }
        );
        const fetchedUser = res.data.response;
        setUser(fetchedUser);
        setName(fetchedUser?.name || "");
        setEmail(fetchedUser?.email || "");
        setPhone(fetchedUser?.phone || "");
        setCountryCode(fetchedUser?.meta?.COUNTRY_CODE || "+91");
        // Convert SVG to PNG for DiceBear avatars
        let profileImageUrl = fetchedUser?.meta?.profileImage || null;
        if (profileImageUrl && profileImageUrl.includes("dicebear.com")) {
          profileImageUrl = profileImageUrl.replace("/svg?", "/png?");
        }
        setProfileImage(profileImageUrl);
      } catch (error) {
        console.error("Error fetching user data:", error);
        setErrorMessage("Failed to load profile data.");
      } finally {
        setLoading(false);
      }
    };

    if (userId && CURRENT_TOKEN) {
      fetchUserData();
    }
  }, [userId, CURRENT_TOKEN]);

  const handleImagePick = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  const handleSaveChanges = async () => {
    setErrorMessage(""); // Clear previous errors
    try {
      // Client-side validation
      if (!name || !email || !phone) {
        setErrorMessage("All fields are required.");
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setErrorMessage("Please enter a valid email address.");
        return;
      }

      if (phone.length < 7 || phone.length > 15) {
        // Basic phone length validation
        setErrorMessage("Please enter a valid phone number.");
        return;
      }

      // Convert SVG to PNG for DiceBear avatars before saving
      let profileImageUrl = profileImage;
      if (profileImageUrl && profileImageUrl.includes("dicebear.com")) {
        profileImageUrl = profileImageUrl.replace("/svg?", "/png?");
      }

      const updatedUser: any = {
        name,
        email,
        phone,
        meta: {
          ...(user?.meta || {}), // Ensure existing meta fields are spread
          COUNTRY_CODE: countryCode,
          profileImage: profileImageUrl,
        },
      };

      console.log("Sending profile update data:", updatedUser);
      // Update general user info
      const res = await axios.patch(
        `${Endpoints.USERS_RETRIEVE_USER}/${userId}`,
        updatedUser,
        {
          headers: {
            "x-access-token": CURRENT_TOKEN,
            Authentication: `Basic ${CURRENT_TOKEN}`,
          },
        }
      );
      console.log("Profile updated successfully:", res.data);

      // Handle password change if new password is provided
      if (newPassword) {
        if (!currentPassword) {
          setErrorMessage(
            "Current password is required to set a new password."
          );
          return;
        }
        if (newPassword !== confirmNewPassword) {
          setErrorMessage("New password and confirm password do not match.");
          return;
        }

        console.log("Sending password update data:", {
          currentPassword,
          newPassword,
        });
        // Call dedicated password update endpoint
        const passwordUpdateRes = await axios.patch(
          `${Endpoints.USERS_RETRIEVE_USER}/${userId}/password`,
          {
            currentPassword: currentPassword,
            newPassword: newPassword,
          },
          {
            headers: {
              "x-access-token": CURRENT_TOKEN,
              Authentication: `Basic ${CURRENT_TOKEN}`,
            },
          }
        );
        console.log("Password updated successfully:", passwordUpdateRes.data);
      }

      // Check if email or password was changed
      const emailChanged = email !== user?.email;
      const passwordChanged = newPassword !== "";

      if (emailChanged || passwordChanged) {
        setShowLogoutConfirmModal(true); // Show the logout confirmation modal
      } else {
        router.back(); // If no sensitive changes, just go back
      }
    } catch (error: any) {
      console.error("Error updating profile:", error);
      if (error.response) {
        console.error("Error response data:", error.response.data);
        console.error("Error response status:", error.response.status);
        if (error.response.status === 409) {
          if (error.response.data.error === "Email already exists") {
            setShowEmailExistsModal(true);
          } else if (
            error.response.data.error === "Phone number already exists"
          ) {
            setShowPhoneExistsModal(true);
          } else {
            setErrorMessage("Email or phone number already in use.");
          }
        } else if (
          error.response.status === 401 &&
          error.response.data.message === "Incorrect current password."
        ) {
          setErrorMessage("Incorrect current password.");
        } else if (error.response.status === 400) {
          if (error.response.data && error.response.data.message) {
            setErrorMessage(error.response.data.message);
          } else if (error.response.data && error.response.data.error) {
            setErrorMessage(error.response.data.error);
          } else {
            setErrorMessage("Bad request. Please check your input.");
          }
        } else if (error.response.data && error.response.data.message) {
          setErrorMessage(error.response.data.message);
        } else if (error.response.data && error.response.data.error) {
          setErrorMessage(error.response.data.error);
        } else {
          setErrorMessage("An unexpected error occurred.");
        }
      } else if (error.request) {
        console.error("Error request:", error.request);
        setErrorMessage(
          "No response from server. Please check your internet connection."
        );
      } else {
        console.error("Error message:", error.message);
        setErrorMessage("Error setting up the request.");
      }
    }
  };

  const confirmSaveChanges = () => {
    setShowSaveConfirmModal(true);
  };

  const confirmDeleteAccount = () => {
    setShowDeleteConfirmModal(true);
  };

  const handleDeleteAccount = async () => {
    try {
      console.log("Attempting to delete account for userId:", userId);
      await axios.delete(`${Endpoints.USERS_RETRIEVE_USER}/${userId}`, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
          Authentication: `Basic ${CURRENT_TOKEN}`,
        },
      });
      console.log("Account deleted successfully.");
      // Clear session and navigate to a welcome/login screen
      signOut(); // Assuming signOut is available from context or passed as prop
      router.replace("/welcome"); // Navigate to a login screen
    } catch (error) {
      console.error("Error deleting account:", error);
      Alert.alert("Error", "Failed to delete account. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>Loading profile...</Text>
        </View>
      ) : (
        <>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Profile</Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollViewContent}
          >
            <TouchableOpacity
              onPress={handleImagePick}
              style={styles.profileImageContainer}
            >
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="camera-outline" size={40} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your Name"
              />
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Your Email"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Text style={styles.inputLabel}>Phone</Text>
              <View style={styles.phoneInputContainer}>
                <TextInput
                  style={styles.countryCodeInput}
                  value={countryCode}
                  onChangeText={setCountryCode}
                  placeholder="+91"
                />
                <TextInput
                  style={styles.phoneInput}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Your Phone Number"
                  keyboardType="phone-pad"
                />
              </View>

              <Text style={styles.inputLabel}>Current Password</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder="Enter current password (if changing)"
                  secureTextEntry={!showCurrentPassword}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  <Ionicons
                    name={
                      showCurrentPassword ? "eye-off-outline" : "eye-outline"
                    }
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>New Password</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Enter new password"
                  secureTextEntry={!showNewPassword}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowNewPassword(!showNewPassword)}
                >
                  <Ionicons
                    name={showNewPassword ? "eye-off-outline" : "eye-outline"}
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Confirm New Password</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  value={confirmNewPassword}
                  onChangeText={setConfirmNewPassword}
                  placeholder="Confirm new password"
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicons
                    name={
                      showConfirmPassword ? "eye-off-outline" : "eye-outline"
                    }
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>

              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={confirmSaveChanges}
            >
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteAccountButton}
              onPress={confirmDeleteAccount}
            >
              <Ionicons name="trash-outline" size={20} color="#D6336C" />
              <Text style={styles.deleteAccountText}>Delete Account</Text>
            </TouchableOpacity>
          </ScrollView>
        </>
      )}

      {/* Logout Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showLogoutConfirmModal}
        onRequestClose={() => setShowLogoutConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Changes Saved!</Text>
            <Text style={styles.modalText}>
              Your email or password has been updated. Please log in again.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  setShowLogoutConfirmModal(false);
                  signOut();
                  router.replace("/welcome");
                }}
              >
                <Text style={styles.confirmButtonText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Save Changes Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showSaveConfirmModal}
        onRequestClose={() => setShowSaveConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Save</Text>
            <Text style={styles.modalText}>
              Are you sure you want to save these changes?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowSaveConfirmModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  setShowSaveConfirmModal(false);
                  handleSaveChanges();
                }}
              >
                <Text style={styles.confirmButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Account Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showDeleteConfirmModal}
        onRequestClose={() => setShowDeleteConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Delete</Text>
            <Text style={styles.modalText}>
              Are you sure you want to delete your account? This action cannot
              be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteConfirmModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  setShowDeleteConfirmModal(false);
                  handleDeleteAccount();
                }}
              >
                <Text style={styles.confirmButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Email Exists Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showEmailExistsModal}
        onRequestClose={() => setShowEmailExistsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Email Already Exists</Text>
            <Text style={styles.modalText}>
              This email address is already registered. Please use a different
              email address.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => setShowEmailExistsModal(false)}
              >
                <Text style={styles.confirmButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Phone Exists Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showPhoneExistsModal}
        onRequestClose={() => setShowPhoneExistsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Phone Number Already Exists</Text>
            <Text style={styles.modalText}>
              This phone number is already registered. Please use a different
              phone number.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => setShowPhoneExistsModal(false)}
              >
                <Text style={styles.confirmButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  backButton: {
    paddingRight: 10,
    paddingVertical: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  profileImageContainer: {
    alignSelf: "center",
    marginVertical: 20,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#D3D3D3",
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#D3D3D3",
    justifyContent: "center",
    alignItems: "center",
  },
  inputSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
    marginTop: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#F9F9F9",
  },
  phoneInputContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  countryCodeInput: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#F9F9F9",
    width: 70,
    marginRight: 10,
  },
  phoneInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#F9F9F9",
  },
  saveButton: {
    backgroundColor: "#FE3C72",
    borderRadius: 12,
    paddingVertical: 15,
    marginHorizontal: 20,
    alignItems: "center",
    marginTop: 20,
  },
  saveButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  deleteAccountButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  deleteAccountText: {
    color: "#D6336C",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 5,
  },
  errorText: {
    color: "red",
    marginTop: 10,
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: width * 0.8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#000",
  },
  modalText: {
    marginBottom: 20,
    textAlign: "center",
    color: "#666",
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "center",
    width: "100%",
  },
  modalButton: {
    borderRadius: 12,
    padding: 10,
    elevation: 2,
    minWidth: 100,
    alignItems: "center",
  },
  confirmButton: {
    backgroundColor: "#D6336C",
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
  },
  cancelButton: {
    backgroundColor: "#F4F4F4",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "bold",
    textAlign: "center",
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  passwordInput: {
    flex: 1,
    paddingRight: 50, // Make room for the eye icon
  },
  passwordToggle: {
    position: "absolute",
    right: 15,
    padding: 5,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 40, // Add padding at the bottom for better scrolling
  },
});
