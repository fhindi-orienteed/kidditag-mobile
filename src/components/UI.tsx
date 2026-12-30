import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { Radii, ThemeColors } from '../theme';

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const bg =
    variant === 'danger'
      ? colors.danger
      : variant === 'secondary'
        ? colors.primarySoft
        : colors.primary;
  const textColor = variant === 'secondary' ? colors.primary : '#ffffff';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        { backgroundColor: bg, opacity: disabled || loading ? 0.6 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function InputField({
  label,
  error,
  secureTextEntry,
  ...props
}: TextInputProps & { label?: string; error?: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View style={styles.fieldWrap}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View style={styles.inputContainer}>
        <TextInput
          placeholderTextColor={colors.textLight}
          {...props}
          secureTextEntry={isPasswordField ? hidden : false}
          style={[
            styles.input,
            isPasswordField && styles.inputWithEye,
            props.multiline && styles.inputMultiline,
            error ? styles.inputError : null,
            props.style,
          ]}
        />
        {isPasswordField ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeBtn}
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function Badge({
  label,
  tone = 'purple',
}: {
  label: string;
  tone?: 'purple' | 'green' | 'red' | 'slate' | 'amber';
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const map = {
    purple: { bg: colors.primarySoft, fg: colors.primary },
    green: { bg: colors.greenSoft, fg: colors.green },
    red: { bg: colors.dangerSoft, fg: colors.danger },
    amber: { bg: colors.amberSoft, fg: colors.amber },
    slate: { bg: colors.borderSubtle, fg: colors.textMuted },
  };
  return (
    <View style={[styles.badge, { backgroundColor: map[tone].bg }]}>
      <Text style={[styles.badgeText, { color: map[tone].fg }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.emptyWrap}>
      {icon ? (
        <View style={styles.emptyIconCircle}>
          <Ionicons name={icon} size={30} color={colors.primary} />
        </View>
      ) : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {actionLabel && onAction ? (
        <PrimaryButton
          title={actionLabel}
          onPress={onAction}
          style={{ marginTop: 16, paddingHorizontal: 24 }}
        />
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  button: {
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 18,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700' as const,
  },
  fieldWrap: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 6,
  },
  inputContainer: {
    position: 'relative' as const,
    justifyContent: 'center' as const,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  inputWithEye: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute' as const,
    right: 12,
    padding: 4,
  },
  inputMultiline: {
    minHeight: 84,
    textAlignVertical: 'top' as const,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start' as const,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
  },
  emptyWrap: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 6,
    textAlign: 'center' as const,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center' as const,
    lineHeight: 19,
  },
});
