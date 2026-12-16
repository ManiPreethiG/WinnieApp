import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Image,
  Platform,
} from "react-native";
import Svg, { Path, Polygon, G, Defs, LinearGradient, Stop } from "react-native-svg";

export default function ZenitsuLoader({ statusMessage = "Loading Winnie..." }) {
  const { width: windowWidth } = useWindowDimensions();
  const TRACK_WIDTH = Math.min(320, windowWidth - 48);
  const ZENITSU_SIZE = 96;
  const TRAVEL_DISTANCE = TRACK_WIDTH - ZENITSU_SIZE + 10;

  // Animations
  const progressAnim = useRef(new Animated.Value(0)).current;
  const thunderFlashAnim = useRef(new Animated.Value(0)).current;
  const auraPulseAnim = useRef(new Animated.Value(1)).current;
  const sparkAnim = useRef(new Animated.Value(0)).current;
  const swordGlowAnim = useRef(new Animated.Value(0.6)).current;

  const [percent, setPercent] = useState(12);

  useEffect(() => {
    // 1. Progress animation (smooth 0 -> 100%)
    const progressAnimation = Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2200,
      useNativeDriver: false,
    });

    // Track percentage
    const id = progressAnim.addListener(({ value }) => {
      setPercent(Math.min(100, Math.max(10, Math.round(value * 100))));
    });

    // 2. Initial Thunderclap Flash
    Animated.sequence([
      Animated.timing(thunderFlashAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(thunderFlashAnim, { toValue: 0.1, duration: 250, useNativeDriver: true }),
      Animated.timing(thunderFlashAnim, { toValue: 0.8, duration: 90, useNativeDriver: true }),
      Animated.timing(thunderFlashAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();

    // 3. Looping Lightning Crackle & Sparks
    // const sparkLoop = Animated.loop(
    //   Animated.sequence([
    //     Animated.timing(sparkAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    //     Animated.timing(sparkAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    //     Animated.timing(sparkAnim, { toValue: 0.9, duration: 100, useNativeDriver: true }),
    //     Animated.timing(sparkAnim, { toValue: 0.2, duration: 70, useNativeDriver: true }),
    //     Animated.timing(sparkAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
    //     Animated.timing(sparkAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
    //   ])
    // );

    // 4. Aura & Sword Glow Pulse
    const auraLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulseAnim, { toValue: 1.15, duration: 450, useNativeDriver: true }),
        Animated.timing(auraPulseAnim, { toValue: 0.92, duration: 450, useNativeDriver: true }),
      ])
    );

    const swordLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(swordGlowAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(swordGlowAnim, { toValue: 0.4, duration: 280, useNativeDriver: true }),
      ])
    );

    progressAnimation.start();
    // sparkLoop.start();
    auraLoop.start();
    swordLoop.start();

    return () => {
      progressAnim.removeListener(id);
      // sparkLoop.stop();
      auraLoop.stop();
      swordLoop.stop();
    };
  }, []);

  // Zenitsu horizontal position linked to progress
  const zenitsuTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRAVEL_DISTANCE],
  });

  // Dynamic status text
  const stageText =
    percent < 30
      ? "Grasping Nichirin Blade... ⚡"
      : percent < 65
      ? "Thunder Breathing: First Form... ⚡"
      : percent < 95
      ? "Thunderclap and Flash! ⚡💨"
      : "Hekireki Issen! 🌟";

  return (
    <View style={styles.container}>
      {/* Screen thunder flash overlay */}
      <Animated.View
        style={[
          styles.screenFlash,
          {
            opacity: thunderFlashAnim,
          },
        ]}
        pointerEvents="none"
      />

      {/* Decorative Title */}
      <View style={styles.titleBox}>
        <Text style={styles.animeKanji}>雷の呼吸 壱ノ型</Text>
        <Text style={styles.winnieBrand}>WINNIE</Text>
        <Text style={styles.breathingFormTitle}>⚡ THUNDERCLAP AND FLASH ⚡</Text>
      </View>

      {/* The Arena / Track Section */}
      <View style={[styles.stageBox, { width: TRACK_WIDTH }]}>
        {/* Background Lightning Strike */}
        <Animated.View
          style={[
            styles.lightningBackdrop,
            {
              opacity: sparkAnim,
              transform: [{ scale: auraPulseAnim }],
            },
          ]}
          pointerEvents="none"
        >
          <Svg width={TRACK_WIDTH} height={140} viewBox={`0 0 ${TRACK_WIDTH} 140`}>
            {/* Ambient lightning branches */}
            <Path
              d={`M 20 10 L ${TRACK_WIDTH * 0.4} 60 L ${TRACK_WIDTH * 0.35} 75 L ${TRACK_WIDTH * 0.65} 115 L ${TRACK_WIDTH * 0.9} 130`}
              stroke="#FFE600"
              strokeWidth="2.5"
              fill="none"
              opacity={0.85}
            />
            <Path
              d={`M ${TRACK_WIDTH * 0.4} 60 L ${TRACK_WIDTH * 0.55} 40 L ${TRACK_WIDTH * 0.75} 80`}
              stroke="#00E5FF"
              strokeWidth="1.8"
              fill="none"
              opacity={0.7}
            />
            <Path
              d={`M 40 120 L 90 90 L 140 115`}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              fill="none"
              opacity={0.6}
            />
          </Svg>
        </Animated.View>

        {/* Zenitsu Running along the bar */}
        <Animated.View
          style={[
            styles.zenitsuRunner,
            {
              transform: [{ translateX: zenitsuTranslateX }],
            },
          ]}
        >
          {/* Electric Dash Trail behind Zenitsu */}
          <Animated.View
            style={[
              styles.dashTrail,
              {
                opacity: sparkAnim,
              },
            ]}
          >
            <Svg width={60} height={50} viewBox="0 0 60 50">
              <Path
                d="M 50 25 L 30 18 L 35 25 L 10 20 L 22 28 L 0 32"
                stroke="#FFE600"
                strokeWidth="2"
                fill="none"
              />
              <Path
                d="M 52 35 L 28 32 L 32 38 L 5 40"
                stroke="#00E5FF"
                strokeWidth="1.5"
                fill="none"
              />
            </Svg>
          </Animated.View>

          {/* Electric Aura around Zenitsu */}
          <Animated.View
            style={[
              styles.zenitsuAura,
              {
                transform: [{ scale: auraPulseAnim }],
                opacity: swordGlowAnim,
              },
            ]}
          />

          {/* Sword hilt spark burst */}
          <Animated.View
            style={[
              styles.swordSpark,
              {
                opacity: swordGlowAnim,
                transform: [{ scale: auraPulseAnim }],
              },
            ]}
          >
            <Svg width={36} height={36} viewBox="0 0 36 36">
              <Polygon
                points="18,2 22,14 34,18 22,22 18,34 14,22 2,18 14,14"
                fill="#FFE600"
                opacity={0.9}
              />
              <Polygon
                points="18,7 20,15 28,18 20,21 18,29 16,21 8,18 16,15"
                fill="#FFFFFF"
              />
            </Svg>
          </Animated.View>

          {/* Zenitsu Sprite */}
          <Image
            source={require("../../assets/zenitsu.png")}
            style={styles.zenitsuImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* ── THE HORIZONTAL PROGRESS BAR ── */}
        <View style={styles.progressBarTrack}>
          {/* Animated Fill Bar */}
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          >
            {/* Electric tip glow */}
            <View style={styles.barTipGlow} />
          </Animated.View>
        </View>
      </View>

      {/* Status & Percent Readout */}
      <View style={styles.statusBox}>
        <Text style={styles.statusText}>{stageText}</Text>
        <Text style={styles.percentText}>{percent}%</Text>
      </View>

      <Text style={styles.flavorSubtitle}>
        {statusMessage || "Preparing your trackers & database..."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0D0A12",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  screenFlash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 230, 0, 0.22)",
    zIndex: 10,
  },
  titleBox: {
    alignItems: "center",
    marginBottom: 20,
  },
  animeKanji: {
    color: "#EAB308",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 4,
    marginBottom: 4,
    opacity: 0.9,
  },
  winnieBrand: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 6,
    textShadowColor: "#FFE600",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  breathingFormTitle: {
    color: "#00E5FF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 6,
  },
  stageBox: {
    height: 160,
    justifyContent: "flex-end",
    position: "relative",
    marginVertical: 12,
  },
  lightningBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  zenitsuRunner: {
    position: "absolute",
    bottom: 12, // sits right on top of the bar
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
  },
  dashTrail: {
    position: "absolute",
    left: -42,
    bottom: 20,
  },
  zenitsuAura: {
    position: "absolute",
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "rgba(254, 240, 138, 0.18)",
    shadowColor: "#FACC15",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 16,
  },
  swordSpark: {
    position: "absolute",
    left: 14,
    bottom: 24,
    zIndex: 3,
  },
  zenitsuImage: {
    width: 96,
    height: 96,
  },
  progressBarTrack: {
    width: "100%",
    height: 12,
    borderRadius: 6,
    backgroundColor: "#1C1726",
    borderWidth: 1.5,
    borderColor: "#EAB308",
    overflow: "hidden",
    shadowColor: "#FFE600",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 10,
    elevation: 4,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#FFE600",
    borderRadius: 6,
    position: "relative",
  },
  barTipGlow: {
    position: "absolute",
    right: 0,
    top: -2,
    bottom: -2,
    width: 8,
    borderRadius: 4,
    backgroundColor: "#00E5FF",
    shadowColor: "#00E5FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 320,
    marginTop: 10,
  },
  statusText: {
    color: "#FACC15",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  percentText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  flavorSubtitle: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "500",
    marginTop: 6,
    textAlign: "center",
  },
});
