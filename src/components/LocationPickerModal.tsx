import { Feather } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RNSIT_LOCATIONS } from '../constants/campus';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';

interface LocationPickerModalProps {
  visible: boolean;
  selectedLocation: string;
  title: string;
  onSelect: (location: string) => void;
  onClose: () => void;
}

export function LocationPickerModal({
  visible,
  selectedLocation,
  title,
  onSelect,
  onClose,
}: LocationPickerModalProps) {
  const { colors } = useTheme();
  const [filterText, setFilterText] = useState('');

  const filteredLocations = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) {
      return RNSIT_LOCATIONS;
    }
    return RNSIT_LOCATIONS.filter((loc) => loc.toLowerCase().includes(q));
  }, [filterText]);

  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={[styles.backdrop, { backgroundColor: colors.overlayScrim }]}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.dialog,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Feather name="x" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <Feather name="search" size={15} color={colors.textSecondary} />
              <TextInput
                value={filterText}
                onChangeText={setFilterText}
                placeholder="Filter RNSIT campus locations..."
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.searchInput,
                  { color: colors.textPrimary, fontFamily: FONTS.regular },
                ]}
              />
            </View>
          </View>

          <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent}>
            {filteredLocations.map((loc) => {
              const isSelected = loc === selectedLocation;
              return (
                <Pressable
                  key={loc}
                  onPress={() => {
                    onSelect(loc);
                    setFilterText('');
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.locRow,
                    {
                      backgroundColor: isSelected
                        ? colors.accentTint
                        : pressed
                          ? colors.panel
                          : colors.card,
                      borderColor: isSelected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Feather
                    name="map-pin"
                    size={15}
                    color={isSelected ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.locText,
                      {
                        color: isSelected ? colors.accent : colors.textPrimary,
                        fontFamily: isSelected ? FONTS.semiBold : FONTS.regular,
                      },
                    ]}
                  >
                    {loc}
                  </Text>
                  {isSelected ? <Feather name="check" size={16} color={colors.accent} /> : null}
                </Pressable>
              );
            })}

            {filteredLocations.length === 0 ? (
              <Text
                style={[
                  styles.emptyText,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                No RNSIT campus location matches "{filterText}".
              </Text>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '80%',
    borderWidth: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
  },
  searchWrap: {
    padding: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2,
  },
  listScroll: {
    maxHeight: 380,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 16,
    gap: 6,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  locText: {
    flex: 1,
    fontSize: 14,
  },
  emptyText: {
    fontSize: 13,
    padding: 12,
  },
});
