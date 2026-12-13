import React from 'react';
import { View } from 'react-native';
import { FilePlus, LogIn, Plus, UserPlus } from 'lucide-react-native';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Text } from '@supporters/ui-native/components/text';

interface FeedHeaderProps {
  isGuest: boolean;
  hasBusiness: boolean;
  userName?: string | null;
  onPostRequirement: () => void;
  onCreatePost: () => void;
  onSignIn: () => void;
  onSignUp: () => void;
}

export function FeedHeader({
  isGuest,
  hasBusiness,
  userName,
  onPostRequirement,
  onCreatePost,
  onSignIn,
  onSignUp,
}: FeedHeaderProps) {
  const firstName = userName?.trim().split(/\s+/)[0];

  if (isGuest) {
    return (
      <View className="border-border bg-card mx-4 mb-3 mt-3 gap-3 rounded-2xl border p-4">
        <View className="gap-1">
          <Text className="text-base font-bold">Trade directly with verified suppliers</Text>
          <Text variant="muted" className="text-xs leading-4">
            Browse catalogues, post requirements, and enquire directly
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Button size="sm" onPress={onSignIn} accessibilityLabel="Sign in">
            <Icon as={LogIn} size={14} className="text-primary-foreground" />
            <Text>Sign in</Text>
          </Button>
          <Button variant="outline" size="sm" onPress={onSignUp} accessibilityLabel="Sign up">
            <Icon as={UserPlus} size={14} />
            <Text>Sign up</Text>
          </Button>
        </View>
      </View>
    );
  }

  if (hasBusiness) {
    return (
      <View className="border-border bg-card mx-4 mb-3 mt-3 gap-3 rounded-2xl border p-4">
        <View className="gap-0.5">
          <Text className="text-base font-bold">
            {firstName ? `${firstName}'s business feed` : 'Your business feed'}
          </Text>
          <Text variant="muted" className="text-xs">
            Post stock updates, offers, or check enquiries
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Button size="sm" onPress={onCreatePost} accessibilityLabel="Create post">
            <Icon as={Plus} size={14} className="text-primary-foreground" />
            <Text>Create post</Text>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onPress={onPostRequirement}
            accessibilityLabel="Post a requirement"
          >
            <Icon as={FilePlus} size={14} />
            <Text>Post requirement</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View className="border-border bg-card mx-4 mb-3 mt-3 gap-3 rounded-2xl border p-4">
      <View className="gap-0.5">
        <Text className="text-base font-bold">Source directly from verified suppliers</Text>
        <Text variant="muted" className="text-xs">
          Post a buying requirement to get quotes from suppliers
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        <Button size="sm" onPress={onPostRequirement} accessibilityLabel="Post a requirement">
          <Icon as={FilePlus} size={14} className="text-primary-foreground" />
          <Text>Post requirement</Text>
        </Button>
      </View>
    </View>
  );
}
