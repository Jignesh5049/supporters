import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Text } from '@supporters/ui-native/components/text';
import { BusinessOnboardingWizard } from '../features/business/components/BusinessOnboardingWizard';
import { hasNoBusiness, useMyBusiness } from '../features/business/hooks';
import { messageForError } from '../lib/api';
import { goBack } from '../lib/navigation/app-navigation';

/** Full-screen 4-step business registration wizard (`/hub/register`). */
export function BusinessRegisterScreen() {
  const business = useMyBusiness();
  // The create mutation updates ownership before the wizard receives its success callback.
  // Keep this wizard mounted from submit through the completion actions.
  const [keepWizardMounted, setKeepWizardMounted] = useState(false);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-background flex-1">
      <View className="border-border bg-card flex-row items-center gap-2 border-b px-3 py-2.5">
        <Button variant="ghost" size="icon" onPress={() => goBack()} accessibilityLabel="Go back">
          <Icon as={ArrowLeft} size={20} />
        </Button>
        <View className="flex-1">
          <Text className="text-base font-bold">Create your business page</Text>
          <Text variant="muted" className="text-xs" numberOfLines={1}>
            Buyers find you by name, category and city.
          </Text>
        </View>
      </View>

      {!keepWizardMounted && business.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : !keepWizardMounted && business.isError && !hasNoBusiness(business.error) ? (
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Text className="text-center">{messageForError(business.error)}</Text>
          <Button variant="outline" onPress={() => business.refetch()}>
            <Text>Try again</Text>
          </Button>
          <Button variant="ghost" onPress={() => goBack()}>
            <Text>Go back</Text>
          </Button>
        </View>
      ) : !keepWizardMounted && business.data ? (
        <View className="flex-1 items-center justify-center gap-4 p-6">
          <View className="bg-success/15 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={CheckCircle2} size={36} className="text-success" />
          </View>
          <Text className="text-center text-lg font-bold">
            {business.data.name} is already live
          </Text>
          <Text variant="muted" className="text-center text-sm">
            Your account already has a business page. Open Business Hub to manage it.
          </Text>
          <View className="mt-2 w-full max-w-sm gap-2">
            <Button onPress={() => router.replace('/hub')}>
              <Text>Open Business Hub</Text>
            </Button>
            <Button variant="outline" onPress={() => goBack()}>
              <Text>Go back</Text>
            </Button>
          </View>
        </View>
      ) : (
        <BusinessOnboardingWizard
          onCancel={() => goBack()}
          onCreationPendingChange={setKeepWizardMounted}
          onDone={() => goBack()}
        />
      )}
    </SafeAreaView>
  );
}
