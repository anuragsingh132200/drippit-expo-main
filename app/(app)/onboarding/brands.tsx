"use client";
import { useBrands } from "@/hooks/useBrands";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useEffect, useMemo } from "react";
import {
  Dimensions,
  View,
  ActivityIndicator,
  SafeAreaView,
  TouchableOpacity,
  Text,
  StyleSheet,
  Image,
  type ImageSourcePropType,
  ScrollView,
} from "react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;
const GRID_PADDING = 20;
const NUM_COLUMNS = 4;
const GAP_SIZE = 10;
const CIRCLE_SIZE =
  (SCREEN_WIDTH - 2 * GRID_PADDING - (NUM_COLUMNS - 1) * GAP_SIZE) /
  NUM_COLUMNS;

// List of required brands (by name, case-insensitive)
const requiredBrandNames = ["izf", "littlebox", "lea", "burgerbae"];

const ProgressBar = () => {
  const totalSteps = 4;
  const currentStep = 3;

  return (
    <View style={styles.progressContainer}>
      {[...Array(totalSteps)].map((_, index) => (
        <View
          key={index}
          style={[
            styles.progressSegment,
            index <= currentStep - 1 ? styles.activeSegment : null,
          ]}
        />
      ))}
    </View>
  );
};

export type VendorRow = {
  id: string;
  name: string;
  poc_email: string;
  poc_phone: string;
  products: any[];
  meta: { PHOTO?: string; CURRENCY?: string };
};

export default function BrandsSelection() {
  const { userId, meta_str } = useLocalSearchParams();
  const meta = meta_str ? JSON.parse(meta_str as string) : {};

  const { brands, loading, error } = useBrands();

  // Find the IDs of the required brands (case-insensitive match)
  const requiredBrandIds = useMemo(
    () =>
      brands
        .filter((b) =>
          requiredBrandNames.includes((b.name || "").toLowerCase())
        )
        .map((b) => b.id),
    [brands]
  );

  // State for optional brands only
  const [optionalSelected, setOptionalSelected] = useState<string[]>([]);

  // All selected brands = required + optional
  const selectedBrands = useMemo(
    () => [
      ...requiredBrandIds,
      ...optionalSelected.filter((id) => !requiredBrandIds.includes(id)),
    ],
    [requiredBrandIds, optionalSelected]
  );

  const alternateSource = require("@/assets/images/brand.png");

  // Separate required and optional brands
  const requiredBrands = useMemo(
    () => brands.filter((b) => requiredBrandIds.includes(b.id)),
    [brands, requiredBrandIds]
  );
  const optionalBrands = useMemo(
    () => brands.filter((b) => !requiredBrandIds.includes(b.id)),
    [brands, requiredBrandIds]
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
        <Text style={styles.loadingText}>Loading brands...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ProgressBar />
      <ScrollView style={{ flex: 1 }}>
        <View style={styles.content}>
          <Text style={styles.title}>Let's Start!</Text>
          <Text style={styles.subtitle}>
            We've picked some top brands for you. Add more you love!
          </Text>

          {/* Required Brands Section */}
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 16,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            Just for you!
          </Text>
          <View style={styles.brandsGrid}>
            {requiredBrands.map((brand) => {
              const isRequired = true;
              const isSelected = selectedBrands.includes(brand.id);
              return (
                <View
                  key={brand.id}
                  style={{ alignItems: "center", width: CIRCLE_SIZE }}
                >
                  <TouchableOpacity
                    style={[
                      styles.brandCircle,
                      isSelected && styles.selectedBrand,
                      isRequired && { opacity: 0.7, borderColor: "#333" },
                    ]}
                    activeOpacity={1}
                    onPress={() => {}}
                  >
                    {brand.meta && brand.meta.PHOTO ? (
                      <Image
                        source={{ uri: brand.meta.PHOTO }}
                        style={styles.brandImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Image
                        source={alternateSource}
                        style={styles.brandImage}
                        resizeMode="contain"
                      />
                    )}
                    <View
                      style={{
                        position: "absolute",
                        bottom: 6,
                        right: 6,
                        backgroundColor: "#fff",
                        borderRadius: 8,
                        padding: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          color: "#333",
                          fontWeight: "bold",
                        }}
                      ></Text>
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.brandLabel} numberOfLines={1}>
                    {brand.name}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Optional Brands Section */}
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 16,
              marginTop: 24,
              marginBottom: 8,
            }}
          >
            More Brands
          </Text>
          <View style={styles.brandsGrid}>
            {optionalBrands.map((brand) => {
              const isRequired = false;
              const isSelected = selectedBrands.includes(brand.id);
              return (
                <View
                  key={brand.id}
                  style={{ alignItems: "center", width: CIRCLE_SIZE }}
                >
                  <TouchableOpacity
                    style={[
                      styles.brandCircle,
                      isSelected && styles.selectedBrand,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setOptionalSelected((prev) =>
                        prev.includes(brand.id)
                          ? prev.filter((id) => id !== brand.id)
                          : [...prev, brand.id]
                      );
                    }}
                  >
                    {brand.meta && brand.meta.PHOTO ? (
                      <Image
                        source={{ uri: brand.meta.PHOTO }}
                        style={styles.brandImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Image
                        source={alternateSource}
                        style={styles.brandImage}
                        resizeMode="contain"
                      />
                    )}
                  </TouchableOpacity>
                  <Text style={styles.brandLabel} numberOfLines={1}>
                    {brand.name}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            selectedBrands.length < 3 && styles.disabledButton,
          ]}
          onPress={() =>
            router.navigate({
              pathname: "/onboarding/final",
              params: {
                userId,
                meta_str: JSON.stringify({
                  ...meta,
                  PREFERRED_BRANDS: Array.from(
                    new Set([...requiredBrandIds, ...optionalSelected])
                  ),
                }),
              },
            })
          }
          disabled={selectedBrands.length < 3}
        >
          <Text style={styles.buttonText}>
            {selectedBrands.length < 3
              ? `Select ${3 - selectedBrands.length} more brand${
                  selectedBrands.length === 2 ? "" : "s"
                }`
              : "Continue"}
          </Text>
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
  content: {
    paddingHorizontal: GRID_PADDING,
    paddingBottom: 120,
  },
  progressContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 60,
    gap: 4,
    marginBottom: 20,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    backgroundColor: "#E5E5E5",
    borderRadius: 2,
    marginHorizontal: 2,
  },
  activeSegment: {
    backgroundColor: "#000000",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 32,
  },
  brandsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP_SIZE,
    rowGap: 16,
    justifyContent: "flex-start",
  },
  brandCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    // backgroundColor: "#fff",
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: 1 },
    // shadowOpacity: 0.08,
    // shadowRadius: 2,
    // elevation: 2,
  },
  selectedBrand: {
    borderColor: "#000",
    borderWidth: 2,
    backgroundColor: "#f5f5f5",
  },
  brandImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#fff",
  },
  buttonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingBottom: 40,
    backgroundColor: "rgba(255, 255, 255, 1)",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  button: {
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 30,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  brandLabel: {
    marginTop: 4,
    fontSize: 12,
    color: "#222",
    textAlign: "center",
    maxWidth: CIRCLE_SIZE,
  },
});
