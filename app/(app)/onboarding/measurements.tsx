import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";

const ProgressBar = () => {
  const totalSteps = 4;
  const currentStep = 2;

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

export default function Measurements() {
  const [measurements, setMeasurements] = useState({
    hip: 39,
    waist: 24,
    bust: 34,
  });
  const { userId, meta_str } = useLocalSearchParams();
  const [fitPreference, setFitPreference] = useState("true-to-size");
  const meta = JSON.parse(meta_str as string);

  const adjustMeasurement = (
    type: keyof typeof measurements,
    increment: boolean
  ) => {
    setMeasurements((prev) => ({
      ...prev,
      [type]: prev[type] + (increment ? 1 : -1),
    }));
  };

  return (
    <View style={styles.container}>
      <ProgressBar />
      <View style={styles.container1}>
        <Text style={styles.title}>Measurements</Text>
        <Text style={styles.subtitle}>Round to the nearest inch</Text>

        {Object.entries(measurements).map(([type, value]) => (
          <View key={type} style={styles.measurementRow}>
            <Text style={styles.measurementType}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
            <View style={styles.controls}>
              <TouchableOpacity
                onPress={() =>
                  adjustMeasurement(type as keyof typeof measurements, false)
                }
                style={styles.controlButton}
              >
                <Text style={styles.controlText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.measurementValue}>{value}</Text>
              <TouchableOpacity
                onPress={() =>
                  adjustMeasurement(type as keyof typeof measurements, true)
                }
                style={styles.controlButton}
              >
                <Text style={styles.controlText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <View style={styles.fitPreference}>
          <Text style={styles.fitTitle}>My preferred fit is...</Text>
          <View style={styles.fitOptions}>
            <TouchableOpacity
              style={[
                styles.fitOption,
                fitPreference === "tight" && styles.selectedFit,
              ]}
              onPress={() => setFitPreference("tight")}
            >
              <Text
                style={[
                  styles.fitOptionText,
                  fitPreference === "tight" && styles.selectedFitText,
                ]}
              >
                Tight
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.fitOption,
                fitPreference === "true-to-size" && styles.selectedFit,
              ]}
              onPress={() => setFitPreference("true-to-size")}
            >
              <Text
                style={[
                  styles.fitOptionText,
                  fitPreference === "true-to-size" && styles.selectedFitText,
                ]}
              >
                True to size
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.fitOption,
                fitPreference === "oversized" && styles.selectedFit,
              ]}
              onPress={() => setFitPreference("oversized")}
            >
              <Text
                style={[
                  styles.fitOptionText,
                  fitPreference === "oversized" && styles.selectedFitText,
                ]}
              >
                Oversized
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            router.navigate({
              pathname: "/onboarding/brands",
              params: {
                userId,
                meta_str: JSON.stringify({
                  ...meta,
                  MEASUREMENT_META: {
                    DATA: measurements,
                    FIT_PREFERENCE: fitPreference,
                  },
                }),
              },
            })
          }
        >
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  container1: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 20,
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
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 40,
  },
  measurementRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  measurementType: {
    fontSize: 18,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  controlText: {
    fontSize: 24,
  },
  measurementValue: {
    fontSize: 20,
    fontWeight: "500",
    width: 40,
    textAlign: "center",
  },
  fitPreference: {
    marginTop: 40,
  },
  fitTitle: {
    fontSize: 18,
    marginBottom: 20,
  },
  fitOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  fitOption: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 15,
    width: "30%",
    alignItems: "center",
  },
  selectedFit: {
    borderColor: "#000",
    backgroundColor: "#000",
  },
  fitOptionText: {
    color: "#000",
  },
  selectedFitText: {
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
