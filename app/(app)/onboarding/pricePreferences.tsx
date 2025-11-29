import { priceRanges } from "@/constants/Onboarding";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  SafeAreaView,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
} from "react-native";

const ProgressBar = () => {
  const totalSteps = 4;
  const currentStep = 1;

  return (
    <View style={styles.progressContainer}>
      {[...Array(totalSteps)].map((_, index) => (
        <View
          key={index}
          style={[
            styles.progressSegment,
            index < currentStep ? styles.activeSegment : null,
          ]}
        />
      ))}
    </View>
  );
};

export default function PricePreferencesScreen() {
  const params = useLocalSearchParams();
  const [selectedRanges, setSelectedRanges] = useState<string[]>([]);
  const { userId, meta_str } = params;
  let meta = { COUNTRY_CODE: "+91" };
  if (typeof meta_str === "string") {
    meta = JSON.parse(meta_str);
  }

  const toggleRange = (range: string) => {
    setSelectedRanges((prevRanges) =>
      prevRanges.includes(range)
        ? prevRanges.filter((r) => r !== range)
        : [...prevRanges, range]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ProgressBar />
      <View style={styles.content}>
        <Text style={styles.title}>Price Preferences</Text>
        <Text style={styles.subtitle}>
          This helps curate your feed but doesn't set strict limits
        </Text>

        <View style={styles.rangesContainer}>
          {priceRanges.map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.rangeButton,
                selectedRanges.includes(range) && styles.selectedRange,
              ]}
              onPress={() => toggleRange(range)}
            >
              <Text
                style={[
                  styles.rangeText,
                  selectedRanges.includes(range) && styles.selectedRangeText,
                ]}
              >
                {range}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            router.navigate({
              pathname: "/onboarding/measurements",
              params: {
                userId,
                meta_str: JSON.stringify({
                  ...meta,
                  SELECTED_RANGES: selectedRanges,
                }),
              },
            });
          }}
        >
          <Text style={styles.buttonText}>Continue</Text>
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
  progressContainer: {
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    gap: 4,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    backgroundColor: "#E5E5E5",
    borderRadius: 2,
  },
  activeSegment: {
    backgroundColor: "#000000",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 0,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 40,
    lineHeight: 22,
  },
  rangesContainer: {
    gap: 12,
  },
  rangeButton: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 30,
    padding: 16,
  },
  selectedRange: {
    borderColor: "#000",
    backgroundColor: "#000",
  },
  rangeText: {
    fontSize: 16,
    textAlign: "center",
    color: "#000",
  },
  selectedRangeText: {
    color: "#fff",
  },
  button: {
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 30,
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});
