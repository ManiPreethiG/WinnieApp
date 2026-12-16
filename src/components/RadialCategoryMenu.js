import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  Animated,
  StyleSheet,
  Platform,
} from "react-native";
import Svg, { Circle, Path, Rect, Line } from "react-native-svg";

const USE_NATIVE_DRIVER = Platform.OS !== "web";

function CategorySvgIcon({ categoryKey, color = "#1F2421", size = 26 }) {
  if (categoryKey === "habits") {
    // Flame / growth icon
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12.5 2.5C12.5 2.5 16.5 6.2 16.5 10.5C16.5 11.7 16.1 12.7 15.5 13.5C16.7 12.8 17.5 11.4 17.5 9.8C19.3 11.3 20 13.4 20 15.2C20 19.3 16.6 22 12.2 22C7.8 22 4.5 19 4.5 14.8C4.5 11.5 6.8 8.7 9 6.6C10.5 5.2 11.8 3.9 12.5 2.5Z"
          fill={color}
        />
        <Path
          d="M12.2 13.2C10.9 14.4 10.2 15.6 10.2 17C10.2 18.4 11.1 19.5 12.4 19.5C13.8 19.5 14.7 18.4 14.7 16.9C14.7 15.4 13.7 14.2 12.2 13.2Z"
          fill="#B7F0C8"
        />
      </Svg>
    );
  }

  if (categoryKey === "finance") {
    // Shopping cart / finance icon matching the reference top icon
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M3 4H5.3L7.4 14.4C7.6 15.3 8.4 16 9.3 16H17.6C18.5 16 19.3 15.4 19.5 14.5L21 7.5H6.2"
          stroke={color}
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line x1="9" y1="10.5" x2="19.5" y2="10.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        <Circle cx="9.5" cy="19.5" r="1.7" fill={color} />
        <Circle cx="17.5" cy="19.5" r="1.7" fill={color} />
      </Svg>
    );
  }

  if (categoryKey === "planning") {
    // Checklist / notes card icon
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect
          x="4.5"
          y="3.5"
          width="15"
          height="17"
          rx="3"
          stroke={color}
          strokeWidth={2}
        />
        <Path
          d="M8.5 9.2L10 10.7L12.8 7.8"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line x1="14.5" y1="9.5" x2="16.5" y2="9.5" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        <Path
          d="M8.5 14.5L10 16L12.8 13.1"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line x1="14.5" y1="14.8" x2="16.5" y2="14.8" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      </Svg>
    );
  }

  // Health & Wellness: heart icon matching the reference bottom icon
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.5C12 20.5 4.2 15.2 4.2 9.4C4.2 6.6 6.4 4.5 9 4.5C10.6 4.5 11.5 5.3 12 6.2C12.5 5.3 13.4 4.5 15 4.5C17.6 4.5 19.8 6.6 19.8 9.4C19.8 15.2 12 20.5 12 20.5Z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * Animated half-circular radial menu anchored on the left side.
 * Renders a dashed-ring close hub and pastel category circles fanning out in a semicircle.
 */
export default function RadialCategoryMenu({
  visible,
  onClose,
  categories,
  activeCategoryKey,
  onSelectCategory,
  viewportWidth,
  viewportHeight,
  containerLeft = 0,
  containerWidth,
  themeColors,
}) {
  const [modalVisible, setModalVisible] = useState(visible);
  const [backdropAnim] = useState(() => new Animated.Value(0));
  const [hubAnim] = useState(() => new Animated.Value(0));
  const [itemAnims] = useState(() => Array.from({ length: 8 }, () => new Animated.Value(0)));

  if (visible && !modalVisible) {
    setModalVisible(true);
  }

  const count = Math.min(categories.length, itemAnims.length);

  useEffect(() => {
    const activeAnims = itemAnims.slice(0, count);
    if (visible) {
      backdropAnim.setValue(0);
      hubAnim.setValue(0);
      activeAnims.forEach((anim) => anim.setValue(0));

      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(hubAnim, {
          toValue: 1,
          tension: 90,
          friction: 9,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.stagger(
          45,
          activeAnims.map((anim) =>
            Animated.spring(anim, {
              toValue: 1,
              tension: 75,
              friction: 8,
              useNativeDriver: USE_NATIVE_DRIVER,
            })
          )
        ),
      ]).start();
    } else if (modalVisible) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(hubAnim, {
          toValue: 0,
          duration: 170,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        ...activeAnims.map((anim) =>
          Animated.timing(anim, {
            toValue: 0,
            duration: 150,
            useNativeDriver: USE_NATIVE_DRIVER,
          })
        ),
      ]).start(({ finished }) => {
        if (finished) setModalVisible(false);
      });
    }
  }, [visible, modalVisible, count, backdropAnim, hubAnim, itemAnims]);

  if (!modalVisible) return null;

  const effectiveWidth = containerWidth || viewportWidth;
  const hubSize = Math.round(Math.min(Math.max(effectiveWidth * 0.145, 54), 66));
  const itemSize = Math.round(Math.min(Math.max(effectiveWidth * 0.155, 58), 70));
  const maxSafeRadius = Math.max(106, Math.min(effectiveWidth * 0.42, viewportHeight * 0.28));
  const radius = Math.round(Math.min(Math.max(effectiveWidth * 0.34, 114), maxSafeRadius, 175));

  const hubCenterX = containerLeft + Math.round(Math.max(22, effectiveWidth * 0.06)) + hubSize / 2;
  const hubCenterY = Math.round(viewportHeight * 0.56);

  const startDeg = count <= 3 ? -56 : -68;
  const endDeg = count <= 3 ? 56 : 68;

  const hubScale = hubAnim.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const hubRotate = hubAnim.interpolate({ inputRange: [0, 1], outputRange: ["-45deg", "0deg"] });

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Dimmed backdrop */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(10, 8, 7, 0.62)", opacity: backdropAnim },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close category menu" />
        </Animated.View>

        {/* Radial Category Items fanning out in a half-circle to the right */}
        {categories.map((cat, idx) => {
          const deg = count === 1 ? 0 : startDeg + (idx * (endDeg - startDeg)) / (count - 1);
          const rad = (deg * Math.PI) / 180;
          const targetOffsetX = Math.cos(rad) * radius;
          const targetOffsetY = Math.sin(rad) * radius;

          const anim = itemAnims[idx];
          const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [0, targetOffsetX] });
          const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [0, targetOffsetY] });
          const itemScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] });
          const isActive = cat.key === activeCategoryKey;

          const boxW = Math.max(itemSize + 44, 108);
          const boxH = itemSize + 28;

          return (
            <Animated.View
              key={cat.key}
              style={[
                styles.radialSlot,
                {
                  width: boxW,
                  height: boxH,
                  left: hubCenterX - boxW / 2,
                  top: hubCenterY - itemSize / 2,
                  opacity: anim,
                  transform: [{ translateX: tx }, { translateY: ty }, { scale: itemScale }],
                },
              ]}
              pointerEvents="box-none"
            >
              <Pressable
                onPress={() => {
                  onSelectCategory(cat.key);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.itemPressable,
                  pressed && { transform: [{ scale: 0.94 }] },
                ]}
                accessibilityRole="button"
                accessibilityLabel={cat.label}
              >
                <View
                  style={[
                    styles.pastelCircle,
                    {
                      width: itemSize,
                      height: itemSize,
                      borderRadius: itemSize / 2,
                      backgroundColor: cat.pastelBg,
                      borderWidth: isActive ? 3 : 1.5,
                      borderColor: isActive ? cat.accent : "rgba(255,255,255,0.45)",
                    },
                  ]}
                >
                  <CategorySvgIcon
                    categoryKey={cat.key}
                    color={cat.iconColor}
                    size={Math.round(itemSize * 0.44)}
                  />
                </View>

                <View
                  style={[
                    styles.labelPill,
                    {
                      backgroundColor: isActive ? cat.accent : themeColors.surfaceRaised,
                      borderColor: isActive ? cat.accent : themeColors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.labelText,
                      { color: isActive ? "#FFFFFF" : themeColors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {cat.shortLabel}
                  </Text>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        {/* Left-anchored Close Hub */}
        <Animated.View
          style={[
            styles.hubWrap,
            {
              width: hubSize,
              height: hubSize,
              left: hubCenterX - hubSize / 2,
              top: hubCenterY - hubSize / 2,
              opacity: hubAnim,
              transform: [{ scale: hubScale }, { rotate: hubRotate }],
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.hubBtn,
              {
                width: hubSize,
                height: hubSize,
                borderRadius: hubSize / 2,
                backgroundColor: "#E8C0B2",
              },
              pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
          >
            <Svg width={Math.round(hubSize * 0.42)} height={Math.round(hubSize * 0.42)} viewBox="0 0 24 24">
              <Line x1="5" y1="5" x2="19" y2="19" stroke="#5E5754" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1="19" y1="5" x2="5" y2="19" stroke="#5E5754" strokeWidth={3.5} strokeLinecap="round" />
            </Svg>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hubWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  hubBtn: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  radialSlot: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "flex-start",
    zIndex: 15,
  },
  itemPressable: {
    alignItems: "center",
  },
  pastelCircle: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 7,
  },
  labelPill: {
    marginTop: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  labelText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.1,
  },
});
