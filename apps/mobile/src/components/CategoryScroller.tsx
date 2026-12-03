import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useCategoriesQuery } from '../features/categories/hooks';
import { colors } from '../styles/theme';

/** The id that means "every category". */
export const ALL_CATEGORIES = 'all';

interface CategoryScrollerProps {
  /** A category id from the API, or `ALL_CATEGORIES`. */
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

/** Category pills from `GET /v1/categories`. Shows only "All" until they load. */
export function CategoryScroller({ selectedCategory, onSelectCategory }: CategoryScrollerProps) {
  const { data } = useCategoriesQuery();
  const pills = [
    { id: ALL_CATEGORIES, name: 'All' },
    ...(data?.data ?? []).map((category) => ({ id: category.id, name: category.name })),
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {pills.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => onSelectCategory(cat.id)}
              style={[
                styles.categoryPill,
                isSelected ? styles.categoryPillActive : styles.categoryPillInactive,
              ]}
              activeOpacity={0.75}
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                style={[
                  styles.categoryText,
                  isSelected ? styles.categoryTextActive : styles.categoryTextInactive,
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: 10,
    gap: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 6,
  },
  categoryPillActive: {
    backgroundColor: colors.primary,
  },
  categoryPillInactive: {
    backgroundColor: colors.background,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  categoryTextInactive: {
    color: '#667085',
  },
});
