import { useSession } from "@/context/ctx";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import AntDesign from "@expo/vector-icons/AntDesign";
import Feather from "@expo/vector-icons/Feather";
import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Text,
  SafeAreaView,
  StyleSheet,
  Image,
  Dimensions,
  Modal,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import { useCart } from "@/context/CartContext";

const { width } = Dimensions.get("window");
const cardWidth = (width - 48) / 2;

const SearchBar = ({ setQueryResults }: any) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false); // State for loading modal

  return (
    <View>
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder=" What's on your mind?"
          placeholderTextColor="#666"
          value={query}
          onChangeText={setQuery}
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={() => {
            setLoading(true);
            console.log("Query received: ", query);
            axios
              .post(Endpoints.SEARCH_CREATE_SEARCH, { query })
              .then((res) => {
                console.log("length of results: ", res.data.ai.length);
                setQueryResults(res.data.ai);
              })
              .finally(() => {
                setLoading(false);
              });
          }}
        >
          <Text style={styles.searchButtonText}>Go</Text>
        </TouchableOpacity>
      </View>
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.modalContainer}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      </Modal>
    </View>
  );
};

const ImageCard = ({
  title,
  imageUrl,
}: {
  title: string;
  imageUrl: string;
}) => (
  <TouchableOpacity style={styles.card}>
    <Image source={{ uri: imageUrl }} style={styles.cardImage} />
    <View style={styles.cardOverlay}>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  </TouchableOpacity>
);

const TrendingTags = () => (
  <View style={styles.tagsContainer}>
    <Text style={styles.sectionTitle}>Trending this week:</Text>
    <View style={[styles.tagsWrapper, { justifyContent: "center" }]}>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Comfy</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Wedding</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Taylor Swift</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Beach</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Nikki Beach</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tag}>
        <Text style={styles.tagText}>Old Money</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const SearchByVibe = () => (
  <View style={styles.vibeContainer}>
    <View style={styles.vibeIconContainer}>
      <Feather name="search" size={48} color="#000" />
    </View>
    <Text style={styles.vibeTitle}>Search by Vibe</Text>
    <Text style={styles.vibeSubtitle}>Ex. Cute Dress</Text>
  </View>
);

const TrendingContent = () => (
  <>
    <SearchBar />
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Summer Break Specials</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dsScroll}
      >
        <ImageCard
          title="Tops"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
        <ImageCard
          title="Dresses"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
        <ImageCard
          title="Tops"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
      </ScrollView>
    </View>
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Browse Wishlist</Text>
      <View style={styles.gridContainer}>
        <ImageCard
          title="Trending"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
        <ImageCard
          title="Popular @Duke"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
        <ImageCard
          title="Trending"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
        <ImageCard
          title="Popular @Duke"
          imageUrl="/placeholder.svg?height=200&width=150"
        />
      </View>
    </View>
  </>
);

const AISearchContent = () => {
  const [queryResults, setQueryResults] = useState([]);
  return (
    <>
      <SearchBar setQueryResults={setQueryResults} />
      <TrendingTags />
      <SearchByVibe />
    </>
  );
};

export default function SearchScreen() {
  const { userId, is_cached, cache_str } = useLocalSearchParams();
  const cache = JSON.parse(cache_str as string);
  const { session } = useSession();
  const CURRENT_TOKEN = session as string;
  const [activeTab, setActiveTab] = React.useState("Trending");
  const { cart } = useCart();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <AntDesign name="arrowleft" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "Trending" && styles.activeTab]}
            onPress={() => setActiveTab("Trending")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "Trending" && styles.activeTabText,
              ]}
            >
              Trending
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "AI Search" && styles.activeTab]}
            onPress={() => setActiveTab("AI Search")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "AI Search" && styles.activeTabText,
              ]}
            >
              AI Search
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView style={styles.scrollView}>
        {activeTab === "Trending" ? <TrendingContent /> : <AISearchContent />}
      </ScrollView>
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
                  CURRENT_TOKEN,
                }),
              },
            });
          }}
        >
          <Ionicons name="bookmark-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/coming-soon",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN,
                }),
              },
            });
          }}
        >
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
                  CURRENT_TOKEN: session,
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
                meta_str: JSON.stringify(cache),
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
    backgroundColor: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 10,
  },
  backButton: {
    marginRight: 10,
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    alignContent: "center",
    justifyContent: "center",
    gap: 16,
    marginVertical: 16,
  },
  tab: {
    paddingVertical: 16,
    marginRight: 24,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: "#000",
  },
  tabText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#666",
  },
  activeTabText: {
    color: "#000",
    fontWeight: "600",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    paddingHorizontal: 16,
    height: 40,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
  },
  searchButton: {
    height: 30,
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: "#F5F5F5",
    borderRadius: 16,
  },
  searchButtonText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "500",
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    color: "#000",
  },
  dsScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: cardWidth,
    height: 200,
    marginBottom: 6,
    marginRight: 6,
    borderRadius: 12,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "flex-end",
    padding: 12,
  },
  cardTitle: {
    position: "absolute",
    bottom: 8,
    left: 8,
    color: "white",
    fontWeight: "bold",
  },
  tagsContainer: {
    padding: 16,
    display: "flex",
    justifyContent: "center",
  },
  tagsWrapper: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tagText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  vibeContainer: {
    alignItems: "center",
    padding: 32,
  },
  vibeIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  vibeTitle: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 8,
    color: "#000",
  },
  vibeSubtitle: {
    fontSize: 16,
    color: "#666",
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
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
});
