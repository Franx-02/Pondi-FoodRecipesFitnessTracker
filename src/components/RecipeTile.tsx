import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import type { Recipe } from '@/domain/types';
import { radius } from '@/theme/theme';

interface RecipeTileProps {
  recipe: Recipe;
  size?: number;
  style?: ViewStyle;
  /** Fill the parent instead of using a fixed square. */
  fill?: boolean;
}

/**
 * Stands in for Herbi's generated recipe photography. The tile derives its
 * colour and glyph from the recipe itself, so every dish looks consistent
 * without shipping (or fetching) any image assets.
 */
export function RecipeTile({ recipe, size = 64, style, fill = false }: RecipeTileProps) {
  const box: ViewStyle = fill
    ? { flex: 1, borderRadius: radius.lg }
    : { width: size, height: size, borderRadius: radius.md };

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${recipe.title} illustration`}
      style={[styles.tile, box, { backgroundColor: recipe.accent }, style]}
    >
      <View style={styles.wash} />
      <Text style={[styles.emoji, { fontSize: fill ? 76 : size * 0.46 }]}>{recipe.emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  emoji: { textAlign: 'center' },
});
