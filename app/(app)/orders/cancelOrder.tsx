import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";

const CANCELLATION_REASONS = [
  "Incorrect size ordered",
  "Product not required anymore",
  "Cash issue",
  "Order by mistake",
  "Wants to change color",
  "Duplicate order",
];

export default function CancelOrderScreen() {
  const { orderId, userId } = useLocalSearchParams();
  const [selectedReason, setSelectedReason] = useState(CANCELLATION_REASONS[0]);
  const [comments, setComments] = useState("");

  const handleCancelOrder = async () => {
    try {
      const response = await axios.post(
        Endpoints.ORDERS_RETRIEVE_ORDERS,
        {
          order_id: orderId,
          reason: selectedReason,
          comments,
        },
        {
          headers: {
            "x-access-token": userId,
          },
        }
      );
      Alert.alert("Success", "Your order has been canceled successfully.");
    } catch (error) {
      console.error("Cancellation error:", error);
      Alert.alert(
        "Error",
        "There was an error canceling your order. Please try again."
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cancel Order</Text>
      </View>
      <ScrollView style={styles.scrollView}>
        {CANCELLATION_REASONS.map((reason) => (
          <TouchableOpacity
            key={reason}
            style={styles.reasonButton}
            onPress={() => setSelectedReason(reason)}
          >
            <Text style={styles.reasonText}>{reason}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancelOrder}
        >
          <Text style={styles.cancelButtonText}>Submit Cancellation</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  scrollView: {
    padding: 16,
  },
  reasonButton: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  reasonText: {
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
