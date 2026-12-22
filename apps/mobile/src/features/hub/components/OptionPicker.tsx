import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Input } from '@supporters/ui-native/components/input';
import { Text } from '@supporters/ui-native/components/text';
import { cn } from '@supporters/ui-native/lib/utils';
import { computeDropdownPosition, type DropdownAnchor } from '../dropdown-position';

export interface PickerOption {
  id: string;
  label: string;
}

interface OptionPickerProps {
  title: string;
  placeholder: string;
  options: PickerOption[];
  value: string | null;
  onChange: (id: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  /** Shows a search box above the list; for long lists such as cities. */
  searchable?: boolean;
}

/** A select: opens an anchored dropdown popover near the trigger button. */
export function OptionPicker({
  title,
  placeholder,
  options,
  value,
  onChange,
  isLoading = false,
  disabled = false,
  searchable = false,
}: OptionPickerProps) {
  const triggerRef = useRef<React.ComponentRef<typeof View>>(null);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [anchor, setAnchor] = useState<DropdownAnchor | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const selected = options.find((option) => option.id === value);
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? options.filter((option) => option.label.toLowerCase().includes(term)) : options;
  }, [options, search]);

  useEffect(() => {
    if (!open) {
      setKeyboardHeight(0);
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [open]);

  const openPicker = () => {
    Keyboard.dismiss();
    const node = triggerRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y, width, height) => {
        setAnchor(width > 0 ? { x, y, width, height } : null);
        setOpen(true);
      });
    } else {
      setAnchor(null);
      setOpen(true);
    }
  };

  const close = () => {
    setOpen(false);
    setSearch('');
  };

  const dropdownStyle = computeDropdownPosition(anchor, {
    windowWidth,
    windowHeight,
    insetsTop: insets.top,
    insetsBottom: insets.bottom,
    keyboardHeight,
  });

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <Button
          variant="outline"
          className="justify-between"
          disabled={disabled}
          onPress={openPicker}
          accessibilityLabel={`${title}: ${selected?.label ?? 'not chosen'}`}
        >
          <Text className={selected ? undefined : 'text-muted-foreground'} numberOfLines={1}>
            {selected?.label ?? placeholder}
          </Text>
          <Icon as={ChevronDown} size={16} className="text-muted-foreground" />
        </Button>
      </View>

      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={close}
      >
        <View className="flex-1">
          <Pressable
            style={StyleSheet.absoluteFill}
            className="bg-black/25"
            onPress={close}
            accessibilityLabel={`Close ${title}`}
          />
          <View
            style={[dropdownStyle, styles.dropdownShadow]}
            className="bg-card border-border overflow-hidden rounded-xl border"
          >
            <View className="border-border flex-row items-center justify-between border-b px-3.5 py-2">
              <Text className="text-muted-foreground text-xs font-semibold">{title}</Text>
              <Pressable
                onPress={close}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Icon as={X} size={16} className="text-muted-foreground" />
              </Pressable>
            </View>
            {searchable ? (
              <View className="border-border border-b px-2.5 py-2">
                <Input
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search"
                  autoCapitalize="none"
                  accessibilityLabel={`Search ${title}`}
                />
              </View>
            ) : null}
            {isLoading ? (
              <ActivityIndicator className="my-6" />
            ) : (
              <FlatList
                data={visible}
                keyExtractor={(option) => option.id}
                bounces={false}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <Text variant="muted" className="p-4 text-center text-sm">
                    Nothing to choose from.
                  </Text>
                }
                renderItem={({ item }) => {
                  const isSelected = item.id === value;
                  return (
                    <Pressable
                      onPress={() => {
                        onChange(item.id);
                        close();
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      testID="option-picker-item"
                      className={cn(
                        'min-h-11 flex-row items-center justify-between px-3.5 py-2.5',
                        isSelected && 'bg-primary/10',
                      )}
                    >
                      <Text
                        className={cn(
                          'flex-1 pr-2 text-sm',
                          isSelected && 'text-primary font-semibold',
                        )}
                      >
                        {item.label}
                      </Text>
                      {isSelected ? <Icon as={Check} size={16} className="text-primary" /> : null}
                    </Pressable>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dropdownShadow: {
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
});
