import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColor, ThemeColors } from '@/constants/theme';
import { useTransfer } from '@/hooks/use-qbit';
import { useTheme } from '@/hooks/use-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { getConnectionStatus, getExternalIPs, type ConnectionTone } from '@/lib/utils';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

const TONES: Record<ConnectionTone, { icon: MaterialIconName; color: ThemeColor }> = {
  positive: { icon: 'verified-user', color: 'stateGreen' },
  warning: { icon: 'security', color: 'stateYellow' },
  negative: { icon: 'block', color: 'stateRed' },
  unknown: { icon: 'help-outline', color: 'textSubtle' },
};

/** qBittorrent's own network state, like the status bar of its web UI. */
export function ConnectionStatusBar() {
  const colors = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, isError } = useTransfer();
  // A failed poll keeps the last result around; don't present it as current.
  const transfer = isError ? undefined : data;
  const status = getConnectionStatus(transfer?.connection_status);
  const ips = getExternalIPs(transfer);
  const tone = TONES[status.tone];

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <MaterialIcons name={tone.icon} size={14} color={colors[tone.color]} />
        <Text style={[styles.text, styles.status]} numberOfLines={1}>
          <Text style={[styles.label, { color: colors[tone.color] }]}>{status.label}</Text>
          {` (${status.hint})`}
        </Text>
        <Text style={styles.text}>DHT: {transfer ? `${transfer.dht_nodes} nodes` : 'N/A'}</Text>
      </View>
      <View style={styles.row}>
        <MaterialIcons name="public" size={14} color={colors.textSecondary} />
        <Text style={[styles.text, styles.status]} selectable>
          {ips.length > 1 ? 'External IPs' : 'External IP'}: {ips.join(', ') || 'N/A'}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { paddingHorizontal: 16, paddingTop: 8, gap: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    text: { color: c.textSecondary, fontSize: 12 },
    status: { flex: 1 },
    label: { fontWeight: '600' },
  });
