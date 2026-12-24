/**
 * Liquid Glass building blocks for iOS 26 and later.
 *
 * Everything here falls back to the caller's own opaque styles on Android, the
 * web and older iOS versions, so screens describe one layout and only the
 * material changes.
 */

import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Whether this device renders Liquid Glass.  Constant for the life of the app.
 * The API check guards against early iOS 26 betas, which crash without it.
 */
export const liquidGlass =
  Platform.OS === 'ios' && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

/**
 * Modals holding glass slide in rather than fade: UIKit does not render the
 * effect properly while an ancestor is partly transparent.
 */
export const glassModalAnimation = liquidGlass ? 'slide' : 'fade';

/**
 * Colours for a control that sits on a glass surface.  An opaque control would
 * punch a hole in the material, so on glass it gets a translucent fill instead.
 */
export function fillOnGlass(backgroundColor: string, borderColor: string): ViewStyle {
  return liquidGlass
    ? { backgroundColor: 'rgba(120,120,128,0.18)', borderWidth: 0 }
    : { backgroundColor, borderWidth: 1, borderColor };
}

interface GlassSurfaceProps extends ViewProps {
  /** Extra styles applied only when the surface is rendered as glass. */
  glassStyle?: StyleProp<ViewStyle>;
  /** Lets the glass react to touches.  Only read on mount. */
  interactive?: boolean;
  tintColor?: string;
}

/** A plain `View` that becomes Liquid Glass where the system supports it. */
export function GlassSurface({
  style,
  glassStyle,
  interactive,
  tintColor,
  ...rest
}: GlassSurfaceProps) {
  // The app has its own theme setting, which can differ from the system's.
  const colorScheme = useColorScheme();

  if (!liquidGlass) return <View style={style} {...rest} />;

  return (
    <GlassView
      glassEffectStyle="regular"
      colorScheme={colorScheme}
      isInteractive={interactive}
      tintColor={tintColor}
      style={[style, styles.bare, glassStyle]}
      {...rest}
    />
  );
}

interface DismissableOverlayProps {
  style?: StyleProp<ViewStyle>;
  onDismiss: () => void;
  children: React.ReactNode;
}

/**
 * The dimmed area behind a sheet or dialog; tapping it dismisses.
 *
 * The touch target is a sibling of the content, not its parent.  A pressable
 * parent would hide the content's controls from VoiceOver, and React Native
 * blocks a scroll view from scrolling while one of its ancestors holds the touch.
 */
export function DismissableOverlay({ style, onDismiss, children }: DismissableOverlayProps) {
  return (
    <View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        style={StyleSheet.absoluteFill}
        onPress={onDismiss}
      />
      {children}
    </View>
  );
}

/** The body of a bottom sheet. */
export function GlassSheet({ glassStyle, ...rest }: GlassSurfaceProps) {
  return <GlassSurface glassStyle={[styles.sheet, glassStyle]} {...rest} />;
}

interface PrimaryButtonProps {
  onPress: () => void;
  disabled?: boolean;
  /** The button itself: padding, radius and the fallback background. */
  style?: StyleProp<ViewStyle>;
  /** Outer spacing, kept apart so margins are not part of the glass. */
  containerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** A screen's main action: accent-tinted glass, or a solid accent button. */
export function PrimaryButton({
  onPress,
  disabled = false,
  style,
  containerStyle,
  children,
}: PrimaryButtonProps) {
  const colors = useTheme();

  if (!liquidGlass) {
    return (
      <Pressable
        accessibilityRole="button"
        style={[containerStyle, style]}
        onPress={onPress}
        disabled={disabled}>
        {children}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      style={containerStyle}
      onPress={onPress}
      disabled={disabled}>
      {/* Keyed because `interactive` cannot change once mounted. */}
      <GlassSurface
        key={disabled ? 'disabled' : 'enabled'}
        interactive={!disabled}
        // Dimmed through the tint, since opacity breaks the glass effect.
        tintColor={disabled ? `${colors.accentStrong}80` : colors.accentStrong}
        style={style}
        glassStyle={styles.capsule}>
        {children}
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bare: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
    opacity: 1,
  },
  // Sheets float clear of the screen edges, following the display's corners.
  sheet: {
    marginHorizontal: 8,
    marginBottom: 8,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  capsule: { borderRadius: 26 },
});
