import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCart } from "@/context/CartContext";

export default function ComingSoonScreen() {
  const { userId, is_cached, cache_str } = useLocalSearchParams();
  const cache = cache_str ? JSON.parse(cache_str as string) : {};
  const { cart } = useCart ? useCart() : { cart: [] };
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Coming Soon</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Coming Soon!!</Text>
        <Text style={styles.subtitle}>
          We're working on something exciting!
        </Text>
      </View>

      {/* Bottom Navigation */}
      <View style={styles.bottomTabContainer}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/swipe",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify(cache),
              },
            });
          }}
        >
          <Ionicons name="home-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/closet",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                }),
              },
            });
          }}
        >
          <Ionicons name="bookmark-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabButton} onPress={() => {}}>
          <Ionicons name="compass-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/products/cart",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_CART: cart,
                }),
              },
            });
          }}
        >
          <Ionicons name="cart-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/profile",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify(cache),
              },
            });
          }}
        >
          <Ionicons name="person-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>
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
    fontSize: 22,
    fontFamily: "",
    fontWeight: "600",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
    lineHeight: 24,
  },
  bottomTabContainer: {
    flexDirection: "row",
    height: 60,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
    paddingBottom: 20,
    paddingTop: 8,
    paddingHorizontal: 5,
  },
  tabButton: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
});
