import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ThemeColors } from '@/constants/theme';
import { useConnectionLimits, useSetConnectionLimits } from '@/hooks/use-connection-limits';
import { useTheme } from '@/hooks/use-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { formatConnectionLimit, parseConnectionLimit } from '@/lib/connection-limits';
import { validateMetadataApiUrl } from '@/lib/metadata-api';
import type { ConnectionLimits } from '@/lib/types';
import { useAuthStore } from '@/store';
import { useSettingsStore } from '@/store/settings';
import { useThemeStore, type ThemeMode } from '@/store/theme';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: MaterialIconName }[] = [
  { mode: 'light', label: 'Light', icon: 'light-mode' },
  { mode: 'dark', label: 'Dark', icon: 'dark-mode' },
  { mode: 'system', label: 'System', icon: 'phone-android' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { credentials, clearCredentials } = useAuthStore();

  function handleDisconnect() {
    Alert.alert(
      'Disconnect',
      'Remove saved credentials and go back to the login screen?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => clearCredentials(),
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.card}>
            <ThemePicker />
          </View>
        </View>

        {credentials && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Connection</Text>
            <View style={styles.card}>
              <Row label="Host" value={credentials.host} />
            </View>
          </View>
        )}

        {credentials && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Download Speed</Text>
            <View style={styles.card}>
              <ConnectionLimitsField />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Library</Text>
          <View style={styles.card}>
            <Pressable style={styles.navRow} onPress={() => router.push('/labels')}>
              <Text style={styles.navLabel}>Categories &amp; Tags</Text>
              <Text style={styles.navArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Torrent Metadata</Text>
          <View style={styles.card}>
            <MetadataApiField />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Diagnostics</Text>
          <View style={styles.card}>
            <Pressable style={styles.navRow} onPress={() => router.push('/logs')}>
              <Text style={styles.navLabel}>View App Logs</Text>
              <Text style={styles.navArrow}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Pressable style={styles.dangerBtn} onPress={handleDisconnect}>
            <Text style={styles.dangerBtnText}>Disconnect</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Endpoint used to list a magnet link's files before it is added. */
function MetadataApiField() {
  const styles = useThemedStyles(createStyles);
  const colors = useTheme();
  const storedUrl = useSettingsStore((s) => s.metadataApiUrl);
  const setMetadataApiUrl = useSettingsStore((s) => s.setMetadataApiUrl);
  const [value, setValue] = useState(storedUrl);
  const saved = value.trim() === storedUrl;

  function save() {
    const trimmed = value.trim();
    if (!trimmed) {
      void setMetadataApiUrl('');
      return;
    }
    try {
      void setMetadataApiUrl(validateMetadataApiUrl(trimmed));
    } catch (e) {
      Alert.alert('Invalid URL', e instanceof Error ? e.message : 'Enter a full http(s) URL');
    }
  }

  return (
    <View style={styles.metadataWrap}>
      <Text style={styles.metadataHint}>
        A magnet link carries no file list. Point qbitUI at a service that returns one — it is
        called with the magnet as a <Text style={styles.metadataCode}>magnet</Text> query parameter
        — and you can choose which files to download before adding.
      </Text>
      <View style={styles.metadataRow}>
        <TextInput
          style={styles.metadataInput}
          value={value}
          onChangeText={setValue}
          placeholder="https://example.com/metadata"
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Pressable
          style={[styles.metadataSave, saved && styles.metadataSaveDisabled]}
          onPress={save}
          disabled={saved}>
          <Text style={styles.metadataSaveText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** How many peers qBittorrent may connect to, overall and for each torrent. */
function ConnectionLimitsField() {
  const styles = useThemedStyles(createStyles);
  const { data, error } = useConnectionLimits();

  return (
    <View style={styles.metadataWrap}>
      <Text style={styles.metadataHint}>
        More peers can mean faster torrents when enough are available. This changes the qBittorrent server itself, for everyone using it. Leave a field blank for no limit; very high values can overload some routers.
      </Text>
      {data ? (
        // Keyed on the stored values so the draft resets whenever they change.
        <ConnectionLimitsForm key={`${data.total}/${data.perTorrent}`} limits={data} />
      ) : (
        <Text style={styles.metadataHint}>{error ? error.message : 'Loading…'}</Text>
      )}
    </View>
  );
}

function ConnectionLimitsForm({ limits }: { limits: ConnectionLimits }) {
  const styles = useThemedStyles(createStyles);
  const colors = useTheme();
  const { mutate, isPending } = useSetConnectionLimits();
  const [total, setTotal] = useState(formatConnectionLimit(limits.total));
  const [perTorrent, setPerTorrent] = useState(formatConnectionLimit(limits.perTorrent));

  const next = { total: parseConnectionLimit(total), perTorrent: parseConnectionLimit(perTorrent) };
  const saved = next.total === limits.total && next.perTorrent === limits.perTorrent;
  const disabled = saved || isPending;

  function save() {
    if (next.total === null || next.perTorrent === null) {
      Alert.alert('Invalid limit', 'Enter a whole number of at least 1, or leave the field blank for no limit.');
      return;
    }
    mutate(
      { total: next.total, perTorrent: next.perTorrent },
      { onError: (e) => Alert.alert('Could not save limits', e.message) }
    );
  }

  const fields = [
    { label: 'All torrents', value: total, onChange: setTotal },
    { label: 'Each torrent', value: perTorrent, onChange: setPerTorrent },
  ];

  return (
    <View style={styles.limitsRow}>
      {fields.map((field) => (
        <View key={field.label} style={styles.limitField}>
          <Text style={styles.metadataHint}>{field.label}</Text>
          <TextInput
            style={[styles.metadataInput, styles.limitInput]}
            accessibilityLabel={`Connection limit, ${field.label.toLowerCase()}`}
            value={field.value}
            onChangeText={field.onChange}
            placeholder="No limit"
            placeholderTextColor={colors.placeholder}
            keyboardType="number-pad"
          />
        </View>
      ))}
      <Pressable
        style={[styles.metadataSave, disabled && styles.metadataSaveDisabled]}
        onPress={save}
        disabled={disabled}>
        <Text style={styles.metadataSaveText}>Save</Text>
      </Pressable>
    </View>
  );
}

/** Light / dark / follow-the-system picker. */
function ThemePicker() {
  const styles = useThemedStyles(createStyles);
  const colors = useTheme();
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  return (
    <View style={styles.themeRow}>
      {THEME_OPTIONS.map((option) => {
        const active = mode === option.mode;
        return (
          <Pressable
            key={option.mode}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[styles.themeOption, active && styles.themeOptionActive]}
            onPress={() => setMode(option.mode)}>
            <MaterialIcons
              name={option.icon}
              size={16}
              color={active ? colors.accentText : colors.textSecondary}
            />
            <Text style={[styles.themeOptionText, active && styles.themeOptionTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    rowLabel: { color: c.textSecondary, fontSize: 14 },
    rowValue: { color: c.text, fontSize: 14, flex: 1, textAlign: 'right', marginLeft: 16 },
    safeArea: { flex: 1, backgroundColor: c.background },
    content: { padding: 20, gap: 24 },
    title: { color: c.text, fontSize: 22, fontWeight: '700' },
    section: { gap: 8 },
    sectionTitle: { color: c.textSecondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
    card: {
      backgroundColor: c.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    themeRow: { flexDirection: 'row', gap: 8, padding: 12 },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.borderStrong,
    },
    themeOptionActive: { backgroundColor: c.accentSoft, borderColor: c.accentBorder },
    themeOptionText: { color: c.textSecondary, fontSize: 13, fontWeight: '600' },
    themeOptionTextActive: { color: c.accentText },
    metadataWrap: { padding: 12, gap: 10 },
    metadataHint: { color: c.textSecondary, fontSize: 12, lineHeight: 17 },
    metadataCode: { color: c.accentText, fontFamily: 'monospace', fontSize: 12 },
    metadataRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    metadataInput: {
      flex: 1,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: c.text,
      fontSize: 13,
    },
    metadataSave: {
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 10,
      backgroundColor: c.accentStrong,
    },
    metadataSaveDisabled: { opacity: 0.5 },
    metadataSaveText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
    limitsRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
    limitField: { flex: 1, gap: 4 },
    limitInput: { flex: 0 },
    navRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    navLabel: { color: c.text, fontSize: 14 },
    navArrow: { color: c.textSubtle, fontSize: 20 },
    dangerBtn: {
      backgroundColor: c.dangerSoft,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.dangerBorder,
    },
    dangerBtnText: { color: c.dangerText, fontWeight: '700', fontSize: 15 },
  });
