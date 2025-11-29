import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  Animated,
  ImageBackground,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { TutorialService } from "@/services/local";
import Svg, { Path, Circle } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const { width, height } = Dimensions.get("window");

interface TutorialStep {
  id: string;
  instructions: {
    text: string;
    position: { x: number; y: number };
  }[];
  arrows: {
    type: "swipe-left" | "swipe-right" | "swipe-up" | "info";
    start: { x: number; y: number };
    control: { x: number; y: number };
    end: { x: number; y: number };
  }[];
  buttonText: string;
  backgroundImage?: string;
  animation?: {
    type: "pulse" | "bounce" | "shake";
    duration: number;
  };
}

interface TutorialOverlayProps {
  visible: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  visible,
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const iconScaleAnim = useRef(new Animated.Value(0.8)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const tutorialSteps: TutorialStep[] = [
    {
      id: "right-instructions",
      instructions: [
        {
          text: "Swipe right\nto like",
          position: { x: width * 0.62, y: height * 0.55 },
        },
      ],
      arrows: [
        {
          type: "swipe-right",
          start: { x: width * 0.5, y: height * 0.54 },
          control: { x: width * 0.5, y: height * 0.5 },
          end: { x: width * 0.8, y: height * 0.5 },
        },
      ],
      buttonText: "Next",
    },
    {
      id: "left-instructions",
      instructions: [
        {
          text: "Swipe left\nto dislike",
          position: { x: width * 0.64, y: height * 0.55 },
        },
      ],
      arrows: [
        {
          type: "swipe-left",
          start: { x: width * 0.5, y: height * 0.54 },
          control: { x: width * 0.5, y: height * 0.5 },
          end: { x: width * 0.2, y: height * 0.5 },
        },
      ],
      buttonText: "Next",
    },
    {
      id: "cart-instructions",
      instructions: [
        {
          text: "Swipe up to\nAdd to cart",
          position: { x: width * 0.62, y: height * 0.55 },
        },
      ],
      arrows: [
        {
          type: "swipe-up",
          start: { x: width * 0.5, y: height * 0.5 },
          control: { x: width * 0.5, y: height * 0.5 },
          end: { x: width * 0.5, y: height * 0.3 },
        },
      ],
      buttonText: "Next",
      animation: {
        type: "bounce",
        duration: 800,
      },
    },
    {
      id: "info-instructions",
      instructions: [
        {
          text: "Click to know more\nabout product",
          position: { x: width * 0.5, y: height * 0.2 },
        },
        {
          text: "Click to Add outfit\ninto your wardrobe",
          position: { x: width * 0.5, y: height * 0.7 },
        },
      ],
      arrows: [
        {
          type: "info",
          start: { x: width * 0.6, y: height * 0.27 },
          control: { x: width * 0.9, y: height * 0.3 },
          end: { x: width * 0.89, y: height * 0.25 },
        },
        {
          type: "info",
          start: { x: width * 0.6, y: height * 0.7 },
          control: { x: width * 0.9, y: height * 0.6 },
          end: { x: width * 0.89, y: height * 0.86 },
        },
      ],
      buttonText: "Start Swipping",
      animation: {
        type: "pulse",
        duration: 800,
      },
    },
  ];

  // Animation functions
  const startIconAnimation = (animationType?: string) => {
    switch (animationType) {
      case "pulse":
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.2,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }),
          ])
        ).start();
        break;
      case "bounce":
        Animated.loop(
          Animated.sequence([
            Animated.timing(bounceAnim, {
              toValue: 1,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(bounceAnim, {
              toValue: 0,
              duration: 600,
              useNativeDriver: true,
            }),
          ])
        ).start();
        break;
      case "shake":
        Animated.loop(
          Animated.sequence([
            Animated.timing(shakeAnim, {
              toValue: 10,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(shakeAnim, {
              toValue: -10,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(shakeAnim, {
              toValue: 0,
              duration: 100,
              useNativeDriver: true,
            }),
          ])
        ).start();
        break;
    }
  };

  const stopAnimations = () => {
    pulseAnim.stopAnimation();
    bounceAnim.stopAnimation();
    shakeAnim.stopAnimation();
  };

  useEffect(() => {
    if (visible) {
      // Start entrance animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(iconScaleAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();

      // Animation is handled by startArrowAnimation
    } else {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      iconScaleAnim.setValue(0.8);
      stopAnimations();
    }
  }, [visible, currentStep]);

  const handleNext = () => {
    stopAnimations();
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    await TutorialService.markTutorialAsShown();
    onComplete();
  };

  const handleSkip = async () => {
    await TutorialService.markTutorialAsShown();
    onSkip();
  };

  const animatedValue = useRef(new Animated.Value(0)).current;

  const startArrowAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  useEffect(() => {
    if (visible) {
      startArrowAnimation();
    }
    return () => {
      animatedValue.stopAnimation();
    };
  }, [visible]);

  const currentStepData = tutorialSteps[currentStep];

  if (!visible) return null;

  const iconTransform = [
    { scale: iconScaleAnim },
    {
      translateY: bounceAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -10],
      }),
    },
    { translateX: shakeAnim },
    { scale: pulseAnim },
  ];

  const renderArrow = (arrow: TutorialStep["arrows"][0], index: number) => {
    const path = `M ${arrow.start.x} ${arrow.start.y} Q ${arrow.control.x} ${arrow.control.y} ${arrow.end.x} ${arrow.end.y}`;

    return (
      <Animated.View
        key={index}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: width,
          height: height,
          opacity: fadeAnim,
        }}
      >
        <Svg width={width} height={height}>
          <AnimatedPath
            d={path}
            stroke="#fff"
            strokeWidth={2}
            fill="none"
            strokeDasharray={[8, 8]}
            strokeDashoffset={animatedValue.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -16],
            })}
          />
          {/* Arrow head */}
          <Circle cx={arrow.end.x} cy={arrow.end.y} r={4} fill="#fff" />
        </Svg>
      </Animated.View>
    );
  };

  const renderInstructions = () => {
    return currentStepData.instructions.map((instruction, index) => (
      <Animated.Text
        key={index}
        style={[
          styles.instructionText,
          {
            position: "absolute",
            top: instruction.position.y,
            left: instruction.position.x,
            transform: [
              { translateX: -100 },
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, instruction.position.y],
                }),
              },
              { scale: fadeAnim },
            ],
            opacity: fadeAnim,
          },
        ]}
      >
        {instruction.text}
      </Animated.Text>
    ));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <StatusBar barStyle="light-content" backgroundColor="rgba(0, 0, 0, 0)" />
      <SafeAreaView style={styles.container}>
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <View style={StyleSheet.absoluteFillObject}>
          <View style={StyleSheet.absoluteFillObject}>
            {currentStepData.backgroundImage ? (
              <ImageBackground
                source={{ uri: currentStepData.backgroundImage }}
                style={styles.backgroundImage}
                blurRadius={3}
              >
                <View style={styles.darkOverlay} />
              </ImageBackground>
            ) : (
              <View style={[styles.backgroundImage, styles.fallbackBackground]}>
                <View style={styles.darkOverlay} />
              </View>
            )}
          </View>
          </View>

          {/* Arrows */}
          {currentStepData.arrows.map(renderArrow)}

          {/* Instructions */}
          {renderInstructions()}

          {/* Action Button */}
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                opacity: fadeAnim,
              },
            ]}
          >
            <TouchableOpacity style={styles.actionButton} onPress={handleNext}>
              <Text style={styles.actionButtonText}>
                {currentStepData.buttonText}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  stepIndicator: {
    position: "absolute",
    width: 120,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  glowEffect: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    opacity: 0.6,
    zIndex: -1,
  },
  content: {
    position: "absolute",
    bottom: height * 0.1,
    left: 20,
    right: 20,
    backgroundColor: "#fff",
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    maxHeight: height * 0.4,
  },
  scrollContent: {
    padding: 24,
  },
  stepContent: {
    marginBottom: 24,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 12,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  stepDescription: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "400",
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
    alignItems: "center",
  },
  progressDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  activeProgressDot: {
    backgroundColor: "#667eea",
    transform: [{ scale: 1.2 }],
  },
  completedProgressDot: {
    backgroundColor: "#4CAF50",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  skipButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: "#f8f9fa",
  },
  skipButtonText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "600",
  },
  nextButton: {
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: "center",
  },
  nextButtonText: {
    fontSize: 18,
    color: "#fff",
  },
  backgroundImage: {
    flex: 1,
    resizeMode: "cover",
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  fallbackBackground: {
    backgroundColor: "rgba(0, 0, 0, 0.2)", // Dark fallback background
  },
  instructionText: {
    fontSize: 20,
    color: "#fff",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  actionButton: {
    top: height * 0.35,
    backgroundColor: "#000000ff",
    paddingHorizontal: 24,
    borderColor: "#fff",
    borderWidth: 2,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 8,
  },
  actionButtonText: {
    fontSize: 18,
    color: "#ffffffff",
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});

export default TutorialOverlay;
