import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

interface SignInModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  showSignUp?: boolean;
  showSignIn?: boolean;
  showCancel?: boolean;
}

const { width } = Dimensions.get("window");

export default function SignInModal({
  visible,
  onClose,
  title = "Sign In Required",
  message = "Please create an account or sign in to access this feature.",
  showSignUp = true,
  showSignIn = true,
  showCancel = true,
}: SignInModalProps) {
  const handleSignUp = () => {
    onClose();
    router.navigate({ pathname: "/sign-up", params: { from: "guest" } });
  };

  const handleSignIn = () => {
    onClose();
    router.navigate({ pathname: "/sign-in", params: { from: "guest" } });
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header with icon */}
          <View style={styles.headerContainer}>
            <View style={styles.iconContainer}>
              <Ionicons
                name="person-circle-outline"
                size={40}
                color="#D6336C"
              />
            </View>
            <Text style={styles.modalTitle}>{title}</Text>
          </View>

          {/* Message */}
          <Text style={styles.modalText}>{message}</Text>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {showSignUp && (
              <TouchableOpacity
                style={[styles.button, styles.signUpButton]}
                onPress={handleSignUp}
              >
                <Ionicons
                  name="person-add-outline"
                  size={20}
                  color="#fff"
                  style={styles.buttonIcon}
                />
                <Text style={styles.signUpButtonText}>Sign Up</Text>
              </TouchableOpacity>
            )}

            {showSignIn && (
              <TouchableOpacity
                style={[styles.button, styles.signInButton]}
                onPress={handleSignIn}
              >
                <Ionicons
                  name="log-in-outline"
                  size={20}
                  color="#D6336C"
                  style={styles.buttonIcon}
                />
                <Text style={styles.signInButtonText}>Sign In</Text>
              </TouchableOpacity>
            )}

            {showCancel && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3.84,
    elevation: 5,
    width: width * 0.85,
    maxWidth: 400,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  iconContainer: {
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#000",
    textAlign: "center",
  },
  modalText: {
    fontSize: 16,
    textAlign: "center",
    color: "#666",
    lineHeight: 22,
    marginBottom: 24,
  },
  buttonContainer: {
    width: "100%",
    gap: 12,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 52,
  },
  signUpButton: {
    backgroundColor: "#030712",
  },
  signInButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  cancelButton: {
    backgroundColor: "#F9F9F9",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  buttonIcon: {
    marginRight: 8,
  },
  signUpButtonText: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "600",
  },
  signInButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600",
  },
  cancelButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "600",
  },
});
