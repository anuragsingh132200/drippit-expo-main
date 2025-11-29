import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Alert,
  RefreshControl,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import { useSession } from "@/context/ctx";

interface Order {
  id: string;
  status: string;
  date: string;
  image: string;
  productName: string;
  brand: string;
  size: string;
  exchangeInfo: string;
  expectedDeliveryDate?: string;
  price?: number;
  quantity?: number;
}

export default function RecentOrdersScreen() {
  const { userId } = useLocalSearchParams();
  const { session } = useSession();
  const CURRENT_TOKEN = session as string;
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchOrders = () => {
    setLoading(true);
    axios
      .get(Endpoints.ORDERS_RETRIEVE_ORDERS, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
        },
      })
      .then((response) => {
        if (!Array.isArray(response.data)) {
          setOrders([]);
          setLoading(false);
          return;
        }
        // Sort by date descending
        const sortedOrders = [...response.data].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setOrders(sortedOrders);
        setLoading(false);
      })
      .catch((error) => {
        Alert.alert("Error", "Failed to load orders. Please try again later.");
        setOrders([]);
        setLoading(false);
      });
  };

  // console.log(orders)

  useEffect(() => {
    fetchOrders();
  }, [userId, CURRENT_TOKEN]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
    setRefreshing(false);
  };

  const getExpectedDeliveryDate = (dateString: string, status: string) => {
    if (status === "COMPLETED") {
      return `Delivered on: ${dateString.slice(0, 10)}`;
    }

    let baseDate: Date;
    try {
      baseDate = new Date(dateString);

      if (isNaN(baseDate.getTime())) {
        const parts = dateString.split("/");
        if (parts.length === 3) {
          const month = parseInt(parts[0], 10);
          const day = parseInt(parts[1], 10);
          const year = parseInt(parts[2], 10);

          if (!isNaN(month) && !isNaN(day) && !isNaN(year)) {
            baseDate = new Date(year, month - 1, day);
            if (isNaN(baseDate.getTime())) {
              baseDate = new Date(year, day - 1, month);
            }
          }
        }
      }

      if (isNaN(baseDate.getTime())) {
        console.warn(
          `Could not parse date string: ${dateString}. Using current date as fallback.`
        );
        baseDate = new Date();
      }
    } catch (e) {
      console.error(`Error parsing date string ${dateString}:`, e);
      baseDate = new Date();
    }

    const futureDate = new Date(baseDate.setDate(baseDate.getDate() + 10));
    return `Expected Delivery: ${futureDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })}`;
  };

  const statusColors: Record<string, string> = {
    COMPLETED: "#2196F3",
    SHIPPED: "#00C853",
    PACKED: "#00C853",
    ORDERED: "#FFA500",
    CANCELLED: "#F44336",
    PENDING: "#FFA500",
    OUT_FOR_DELIVERY: "#FFA500",
  };

  const renderOrderCard = useCallback(({ item }: { item: Order }) => {
    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.85}
        onPress={() =>
          router.navigate({
            pathname: "/orders/orderDetails",
            params: { orderId: item.id },
          })
        }
      >
        <Image
          source={
            item.image
              ? { uri: item.image }
              : require("@/assets/images/default-avatar.png")
          }
          style={styles.productImage}
        />
        <View style={styles.productInfo}>
          <Text style={styles.productName}>{item.productName}</Text>
          <Text style={styles.brandName}>{item.brand}</Text>
          <Text style={styles.sizeText}>Size: {item.size}</Text>
          {item.quantity && (
            <Text style={styles.sizeText}>Qty: {item.quantity}</Text>
          )}
          {item.price && (
            <Text style={styles.sizeText}>Price: ₹{item.price}</Text>
          )}
          <Text style={styles.orderDateText}>
            Placed: {new Date(item.date).toLocaleDateString()}
          </Text>
          <Text style={styles.deliveryDate}>
            {getExpectedDeliveryDate(item.date, item.status)}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color="#666"
          style={styles.chevronIcon}
        />
      </TouchableOpacity>
    );
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recent Orders</Text>
        <View style={{ width: 24 }} />
      </View>
      {loading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#FE3C72" />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="package" size={48} color="#999" />
          <Text style={styles.emptyText}>No Pending Orders</Text>
          <Text style={styles.emptySubText}>
            Your pending order history will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderCard}
          contentContainerStyle={styles.scrollViewContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#FE3C72"]}
              tintColor="#FE3C72"
            />
          }
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={true}
        />
      )}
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  scrollViewContent: {
    padding: 16,
    paddingBottom: 40,
  },
  orderCard: {
    marginBottom: 16,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 16,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
  },
  brandName: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  sizeText: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  deliveryDate: {
    fontSize: 12,
    color: "#999",
    marginTop: 8,
  },
  chevronIcon: {
    paddingLeft: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  orderDateText: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
});
