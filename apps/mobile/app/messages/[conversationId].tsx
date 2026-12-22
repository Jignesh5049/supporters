import React from 'react';
import { ChatDetailScreen } from '../../src/screens/ChatDetailScreen';

export default function ConversationRoute() {
  return <ChatDetailScreen />;
}

/** A failing thread shows the recovery screen without leaving the conversation list. */
export { ErrorFallback as ErrorBoundary } from '../../src/components/ErrorFallback';
